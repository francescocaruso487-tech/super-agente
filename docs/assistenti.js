/* Assistenti professionali: chat con IA (Google Gemini, chiave personale salvata solo sul telefono).
   Prima di rispondere cerca tra notizie, atti e bandi raccolti dall'app e li passa all'IA come aggiornamenti. */
(() => {
  const { FIGURE, FONTI, PERSONE, EXTRA_RUOLO, SOFTWARE, C_CAMPI, TIPI_C, I_CAMPI, T_CAMPI, SEZ_C, STATI } = window.AssDati; // docs/figure.js (v329)
  FIGURE.forEach((f) => { const P = PERSONE[f.id]; if (P) { f.stanza = P[0]; f.chips = P[1]; f.comp = P[1].join(", ").toLowerCase(); } if (EXTRA_RUOLO[f.id]) f.ruolo += EXTRA_RUOLO[f.id]; });
  const nomeP = (x) => (x || {}).nome || "";
  if (window.MODELLI) ["pos", "pimus", "scavi", "demolizioni", "duvri", "computo"].forEach((k) => { const m = window.MODELLI[k]; if (m && m.per && !m.per.includes("costruttore")) m.per.push("costruttore"); });
  if (window.CALCOLI) window.CALCOLI.CALC.forEach((c) => { if (["iva", "interessi", "combinazioni", "trave", "costoaz"].includes(c.id) && !c.per.includes("costruttore")) c.per.push("costruttore"); });
  const STOP = new Set("il lo la i gli le un uno una di a da in con su per tra fra e o ma se che chi cui non come cosa quale quali quanto quando dove perché perche è sono ho hai ha abbiamo mi ti ci vi si del dello della dei degli delle al allo alla ai agli alle dal dallo dalla dai dagli dalle nel nello nella nei negli nelle sul sullo sulla sui sugli sulle col questo questa questi queste quello quella devo posso serve servono fare faccio può puo deve io tu lui lei noi voi loro mio mia suo sua più piu anche ancora già gia ogni tutto tutti tutte".split(" "));
  const K = { key: "ass_key", chat: "ass_chat", fig: "ass_fig", mod: "ass_modello", okey: "ass_okey", gkey: "ass_gkey", skey: "ass_skey", ckey: "ass_ckey", zkey: "ass_zkey", wurl: "ass_wurl", wkey: "ass_wkey", wmod: "ass_wmod", kkey: "ass_kkey", rkey: "ass_rkey", nkey: "ass_nkey", lkey: "ass_lkey", mkey: "ass_mkey", tkey: "ass_tkey", jkey: "ass_jkey", pokey: "ass_pokey", xkey: "ass_xkey", fkey: "ass_fkey" };
  const get = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } };
  // salvataggio: se la memoria dell'app è piena non perdiamo dati in silenzio
  const put = (k, v) => {
    try { localStorage.setItem(k, JSON.stringify(v)); return true; }
    catch (e) {
      try { // libera spazio: accorcia le chat delle pratiche chiuse (restano gli ultimi 40 messaggi) e riprova
        Object.keys(localStorage).filter((x) => x.startsWith("ass_p_")).forEach((x) => { const pid = x.slice(6), pr = (JSON.parse(localStorage.getItem("ass_pratiche") || "[]") || []).find((p) => p.id === pid); if (pr && pr.stato !== "aperta") { const M = JSON.parse(localStorage.getItem(x) || "[]"); if (M.length > 40) localStorage.setItem(x, JSON.stringify(M.slice(-40))); } });
        localStorage.setItem(k, JSON.stringify(v)); return true;
      } catch (e2) { window.__memPiena = true; try { const el = document.getElementById("studio-box"); if (el && !document.getElementById("mem-piena")) el.insertAdjacentHTML("afterbegin", '<div id="mem-piena" class="ass-err">⚠️ Memoria dell\'app piena: fai subito la copia di sicurezza (Altro → Backup) e archivia le pratiche chiuse, altrimenti le ultime modifiche non vengono salvate.</div>'); } catch (e3) {} return false; }
    }
  };
  const A = { acc: true, fig: get(K.fig, "geometra"), chat: get(K.chat, {}), bozza: "", attesa: false, errore: "", impost: false };
  const API = "https://generativelanguage.googleapis.com/v1beta";
  // IA di riserva quando Google finisce le richieste gratuite: OpenRouter (modelli :free) e Groq
  const OR = "https://openrouter.ai/api/v1", GQ = "https://api.groq.com/openai/v1", SN = "https://api.sambanova.ai/v1", CO = "https://api.cohere.ai/compatibility/v1", ZA = "https://api.z.ai/api/paas/v4";
  if (!get("ass_ordine_173", false)) { put("ass_ordine", "riserve"); put("ass_ordine_173", true); } // 5/12: Francesco vuole prima le IA gratuite, Google per ultima
  // OmniRoute: router gratuito che gira sul telefono (Termux) o su un PC di casa; l'indirizzo lo scrive Francesco
  const omniURL = () => { let u = String(get(K.wurl, "") || "").trim().replace(/\/+$/, ""); if (!u) return ""; if (!/^https?:\/\//i.test(u)) u = "http://" + u; if (!/\/v1$/i.test(u)) u = u.replace(/\/v1\/.*$/i, "") + "/v1"; return u; };
  // Altre IA gratuite prese dall'elenco di OmniRoute, chiamate direttamente dal telefono (niente server).
  // Kilo risponde anche SENZA chiave (con la chiave gratuita hanno limiti più larghi).
  const EXTRA = [
    { id: "kilo", nome: "Kilo", url: "https://api.kilo.ai/api/gateway", k: "kkey", libera: true, online: (m) => /:free$|^kilo-auto\/free$/.test(m), mod: ["kilo-auto/free", "nvidia/nemotron-3-ultra-550b-a55b:free", "openrouter/free"], ic: "🟡", lim: "gratis senza chiave (sceglie da solo un modello libero)", link: "https://app.kilo.ai/profile", d: "funziona anche senza chiave: sceglie da solo un modello gratuito" },
    { id: "requesty", nome: "Requesty", url: "https://router.requesty.ai/v1", k: "rkey", mod: ["google/gemma-4-31b-it", "nvidia/nemotron-3-ultra-550b-a55b", "nvidia/nemotron-3.5-lightning-30b-a3b"], ic: "🔴", lim: "circa 200 al giorno", link: "https://app.requesty.ai/api-keys", d: "circa 200 richieste gratis al giorno (Gemma, Nemotron)" },
    // 💪 v224: NVIDIA ora ha gratis anche DeepSeek V4 e Kimi K3 (tra i più forti): l'elenco si legge online, questi davanti
    { id: "nvidia", nome: "NVIDIA", url: "https://integrate.api.nvidia.com/v1", k: "nkey", online: (m) => /deepseek-v4|kimi-k[23]|nemotron-3|qwen3\.[5-9]|glm-5/i.test(m), mod: ["deepseek-ai/deepseek-v4-pro", "moonshotai/kimi-k3", "deepseek-ai/deepseek-v4-flash", "nvidia/nemotron-3.5-super-vl-120b-a12b"], ic: "🟩", lim: "circa 40 al minuto", link: "https://build.nvidia.com/settings/api-keys", d: "DeepSeek V4, Kimi K3 e Nemotron gratis (circa 40 al minuto)" },
    // 🌱 v224: Pollinations, chiave gratuita senza carta (quella «pk_» è fatta per le app nel browser); i modelli gratuiti si leggono online
    { id: "pollinations", nome: "Pollinations", url: "https://gen.pollinations.ai/v1", k: "pokey", online: (m) => !/openai|gpt|gemini|grok|claude|midijourney|audio|roblox|evil|unity|search|image/i.test(m), mod: ["kimi", "glm", "deepseek", "mistral"], ic: "🌱", lim: "gratis con limite giornaliero (pollen)", link: "https://enter.pollinations.ai", d: "Kimi, GLM, DeepSeek e Mistral gratis, chiave senza carta" },
    { id: "sealion", nome: "SEA-LION", url: "https://api.sea-lion.ai/v1", k: "lkey", mod: ["aisingapore/Qwen-SEA-LION-v4.5-27B-IT", "aisingapore/Llama-SEA-LION-v3.5-70B-R"], ic: "🦁", lim: "gratis con limite per minuto", link: "https://playground.sea-lion.ai/key-manager", d: "Qwen e Llama gratis (progetto pubblico di Singapore)" },
  ];
  // elenco dei modelli gratuiti letto online (Kilo e OVHcloud lo pubblicano senza chiave), un giorno in memoria; i preferiti restano davanti
  // ⚡ elenco modelli che non risponde: non si riprova a ogni messaggio (prima ogni domanda poteva aspettare 15 s per fornitore prima di partire)
  const modKO = {}; const modFallito = (id) => modKO[id] && Date.now() - modKO[id] < 30 * 6e4;
  async function modelliEx(x) {
    if (!x.online) return x.mod;
    const c = get("ass_mod_" + x.id, null); if (c && Date.now() - c.t < 864e5 && c.lista.length) return c.lista;
    if (modFallito(x.id)) return x.mod;
    try {
      const kk = (x.k ? get(K[x.k], "") : "") || x.anon || "", r = await conTempo(x.url + "/models", kk ? { headers: { Authorization: "Bearer " + kk } } : {}, 15000); if (!r.ok) throw new Error();
      const ids = ((await r.json()).data || []).map((m) => m.id).filter((m) => m && x.online(m) && !/embed|whisper|rerank|guard|safety|vl\b|-vl|vision|tts|audio|image|coder|\b[1-7]b\b/i.test(m));
      const lista = [...x.mod.filter((m) => ids.includes(m)), ...ids.filter((m) => !x.mod.includes(m))].slice(0, 8);
      if (!lista.length) throw new Error(); put("ass_mod_" + x.id, { t: Date.now(), lista }); return lista;
    } catch (e) { modKO[x.id] = Date.now(); return x.mod; }
  }
  // 6/12: la voce «mani libere» usava per sbaglio la stessa casella (ass_libere) delle IA senza chiave: ora ha la sua (ass_mani_libere)
  if (!get("ass_libere_fix187", false)) { if (get("ass_libere", true) === false) localStorage.removeItem("ass_libere"); put("ass_libere_fix187", true); }
  // 6/12 Francesco: tolte SambaNova (chiede la carta), LLM7 e OVHcloud (limiti finiti di continuo)
  if (!get("ass_tolte197", false)) { ["ass_skey", "ass_mkey", "ass_mod_sambanova", "ass_mod_llm7", "ass_mod_ovh"].forEach((k) => localStorage.removeItem(k)); put("ass_tolte197", true); }
  const libere = () => get("ass_libere", true) !== false;
  // 🔑🔑 più chiavi per la stessa IA (idea di free-claude-code): ass_piu = { okey: [seconda, terza…] }; la principale resta in K[...]
  const PIU = ["okey", "gkey", "skey", "zkey", "ckey", ...EXTRA.filter((x) => x.k).map((x) => x.k)];
  const piu = (kn) => ((get("ass_piu", {}) || {})[kn] || []).filter(Boolean);
  const chiaviDi = (kn) => [get(K[kn], ""), ...piu(kn)].filter(Boolean);
  const bid = (id) => String(id).split("#")[0];
  // 🧠 giro che impara (idea di freellmapi): per ogni IA gli ultimi 20 esiti [riuscita 1/0, millisecondi, quando]
  function voto(id, ok, ms) { const V = get("ass_voti", {}); V[id] = [...(V[id] || []), [ok ? 1 : 0, Math.round(ms || 0), Date.now()]].slice(-20); put("ass_voti", V); }
  function punteggio(id) {
    const L = (get("ass_voti", {})[id] || []).filter((x) => Date.now() - x[2] < 7 * 864e5), ok = L.filter((x) => x[0]);
    const ms = ok.length ? ok.reduce((s, x) => s + x[1], 0) / ok.length : 20000;
    const es = esameRecente(id); // v271: l'ultimo esame settimanale pesa poco ma conta (±0,15)
    return (ok.length + 1) / (L.length + 2) - Math.min(ms, 60000) / 600000 + (es == null ? 0 : (es - 0.5) * 0.3); // affidabilità prima di tutto, poi velocità
  }
  // 🎯 v281: scelta per mestiere e per tipo di compito. Mestiere: l'IA che ha risposto giusto alla domanda di quel settore sale (+0,12), chi ha sbagliato scende (−0,12);
  // compito leggero (giardiniere, traduzioni, scelta dei colleghi): conta di più la velocità dell'ultimo esame. Pesi piccoli, mai un'IA esclusa.
  function punteggioPer(id, opz = {}, settore = "") {
    let p = punteggio(id); const x = (get("ass_esami", {}) || {})[id];
    if (x && !x.err && Date.now() - x.d < 21 * 864e5) {
      if (settore && x.s && x.s[settore] != null) p += x.s[settore] ? 0.12 : -0.12;
      if (opz.leggero && x.ms) p -= Math.min(x.ms, 20000) / 200000;
    }
    return p;
  }
  function settoreCorrente(opz = {}) {
    try { const fid = opz.fig || (A.inPratica && (pratica(A.inPratica) || {}).fig) || (A.aperta && (pratica(A.aperta) || {}).fig) || A.fig || ""; return settoreDi(fid); } catch (e) { return ""; }
  }
  function esameRecente(id) { const x = (get("ass_esami", {}) || {})[id]; return x && x.tot && !x.err && Date.now() - x.d < 14 * 864e5 ? x.ok / x.tot : null; }
  // 📅 v271: storico degli esami (ultime 12 volte) e esame automatico una volta a settimana
  const storiaEsami = () => { const S = get("ass_esami_storia", []); return Array.isArray(S) ? S : []; };
  function registraEsame(E) {
    const r = {}; Object.entries(E || {}).forEach(([id, x]) => { if (x && x.tot) r[id] = { ok: x.ok, tot: x.tot, ms: x.ms, err: x.err || "" }; });
    if (!Object.keys(r).length) return;
    put("ass_esami_storia", [...storiaEsami(), { d: Date.now(), r }].slice(-12));
  }
  function esameDovuto() {
    if (!get("ass_esame_auto", true) || get("ass_riservato", false) || !haIA()) return false;
    return Date.now() - (get("ass_esame_ultimo", 0) || 0) > 7 * 864e5;
  }
  function esameSeScaduto() { if (!esameDovuto() || A.attesa || A.esameIn) return false; put("ass_esame_ultimo", Date.now()); esameIA().catch(() => {}); return true; }
  function andamento(id) { const S = storiaEsami(), u = S[S.length - 1], p = S[S.length - 2]; if (!u || !p || !u.r[id] || !p.r[id] || u.r[id].err || p.r[id].err) return ""; const d = u.r[id].ok - p.r[id].ok; return d > 0 ? " ▲" : d < 0 ? " ▼" : " ="; }
  const usaExtra = (x) => !!((x.k && get(K[x.k], "")) || (x.libera && libere()));
  const riserve = () => !!(EXTRA.some(usaExtra) || omniURL() || get(K.okey, "") || get(K.gkey, "") || get(K.ckey, "") || get(K.zkey, ""));
  const haCercaWeb = () => !!(get(K.tkey, "") || get(K.jkey, "") || get(K.xkey, "") || get(K.fkey, ""));
  const haIA = () => !!(get(K.key, "") || riserve());
  const figura = () => FIGURE.find((f) => f.id === A.fig) || FIGURE[0];
  // ---------- archivio pratiche (solo su questo telefono) ----------
  const nuovoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  let PR = get("ass_pratiche", null);
  const salvaLista = () => put("ass_pratiche", PR);
  if (!PR) {
    PR = [];
    for (const [fig, m] of Object.entries(A.chat || {})) if (m && m.length) { const id = nuovoId(); PR.push({ id, fig, titolo: "Prima conversazione", note: "", stato: "aperta", creata: Date.now(), agg: Date.now(), n: m.length, ult: (m[m.length - 2] || {}).t || "" }); put("ass_p_" + id, m); }
    salvaLista(); localStorage.removeItem(K.chat);
  }
  A.aperta = null; A.cache = {}; A.filtro = "aperta"; A.tutte = get("ass_tutte", true); A.profondo = get("ass_profondo", false);
  const msgsDi = (id) => A.cache[id] || (A.cache[id] = get("ass_p_" + id, []));
  const msgs = () => (A.aperta ? msgsDi(A.aperta) : []);
  const pratica = (id) => PR.find((p) => p.id === id);
  // documenti della pratica (IndexedDB, solo sul telefono)
  let dbP = null;
  const db = () => dbP || (dbP = new Promise((ok, ko) => { const r = indexedDB.open("ass_docs", 1); r.onupgradeneeded = () => r.result.createObjectStore("docs", { keyPath: "id" }).createIndex("pid", "pid"); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); }));
  const tx = async (modo, fn) => { const d = await db(); return new Promise((ok, ko) => { const t = d.transaction("docs", modo); const r = fn(t.objectStore("docs")); t.oncomplete = () => ok(r && r.result); t.onerror = () => ko(t.error); }); };
  const docsDi = (pid) => tx("readonly", (st) => st.index("pid").getAll(pid));
  const addDoc = (doc) => tx("readwrite", (st) => st.put(doc));
  const delDoc = (id) => tx("readwrite", (st) => st.delete(id));
  window.delDocStudio = (id) => delDoc(id);
  const delDocsPratica = async (pid) => { for (const d of await docsDi(pid)) await delDoc(d.id); };
  // v341: Cestino (idea da File Guardian): una pratica eliminata resta recuperabile 30 giorni; i documenti si cancellano solo quando scade o si svuota
  window.delDocsPraticaCestino = (pid) => delDocsPratica(pid);
  window.ripristinaPraticaCestino = (p, chat) => { if (!p || PR.some((x) => x.id === p.id)) return false; PR.push(p); if (chat != null) { try { localStorage.setItem("ass_p_" + p.id, chat); } catch (e) { /* pieno */ } } salvaLista(); aggiorna(); return true; };
  A.docs = {};
  const caricaDocs = async (pid) => { A.docs[pid] = (await docsDi(pid).catch(() => [])) || []; const p = pratica(pid); if (p) { const c = A.docs[pid].filter((d) => !d.escluso).map((d) => catDa(d)).slice(0, 40); if (JSON.stringify(c) !== JSON.stringify(p.docCat || [])) { p.docCat = c; salvaLista(); } } aggiorna(); };
  const b64 = (blob) => new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1]); r.readAsDataURL(blob); });
  const MB = (n) => (n / 1048576).toFixed(n < 1048576 ? 2 : 1) + " MB";
  // riferimenti normativi -> link Normattiva
  const TIPI_N = [[/\b(?:d\.?\s?lgs\.?|decreto legislativo)\s*(?:n\.?\s*)?(\d{1,4})\s*(?:\/|del(?:l[' ]\s*)?\s*(?:\d{1,2}\s+\w+\s+)?)\s*(\d{4})/gi, "decreto.legislativo", "D.Lgs."],
    [/\b(?:d\.?\s?p\.?\s?r\.?|decreto del presidente della repubblica)\s*(?:n\.?\s*)?(\d{1,4})\s*(?:\/|del(?:l[' ]\s*)?\s*(?:\d{1,2}\s+\w+\s+)?)\s*(\d{4})/gi, "decreto.del.presidente.della.repubblica", "D.P.R."],
    [/\b(?:d\.?\s?l\.?|decreto[- ]legge)\s*(?:n\.?\s*)?(\d{1,4})\s*(?:\/|del(?:l[' ]\s*)?\s*(?:\d{1,2}\s+\w+\s+)?)\s*(\d{4})/gi, "decreto.legge", "D.L."],
    [/(?<![.\w])(?:legge|l\.)\s*(?:n\.?\s*)?(\d{1,4})\s*(?:\/|del(?:l[' ]\s*)?\s*(?:\d{1,2}\s+\w+\s+)?)\s*(\d{4})/gi, "legge", "Legge"]];
  function norme(t) {
    const viste = new Map();
    for (const [rx, tipo, et] of TIPI_N) for (const m of String(t).matchAll(rx)) {
      const k = `${tipo}:${m[2]};${m[1]}`;
      if (+m[2] < 1940 || +m[2] > 2100 || viste.has(k)) continue;
      viste.set(k, { et: `${et} ${m[1]}/${m[2]}`, url: `https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:${tipo}:${m[2]};${m[1]}` });
    }
    return [...viste.values()].slice(0, 8);
  }
  // strumenti di redazione adatti a ciascuna professione
  const TECN = ["relazione", "parere", "lettera", "istanza", "preventivo", "verbale", "checklist", "controlla"];
  const STRUMENTI = {
    commercialista: ["parere", "lettera", "istanza", "preventivo", "checklist", "controlla"],
    caf: ["lettera", "istanza", "checklist", "controlla"],
    geometra: TECN, ingegnere: TECN, architetto: TECN,
    geologo: ["relazione", "parere", "preventivo", "istanza", "checklist", "controlla"],
    agronomo: ["relazione", "parere", "preventivo", "istanza", "checklist", "controlla"],
    energia: ["relazione", "parere", "preventivo", "checklist", "controlla"],
    condominio: ["verbale", "lettera", "diffida", "preventivo", "checklist", "controlla"],
    acustica: ["relazione", "parere", "preventivo", "checklist", "controlla"],
    archeologo: ["relazione", "lettera", "parere", "checklist", "controlla"],
    antincendio: ["relazione", "istanza", "parere", "checklist", "controlla"],
    digitale: ["parere", "lettera", "checklist", "controlla"],
    valutatore: ["relazione", "parere", "preventivo", "checklist", "controlla"],
    perito: ["relazione", "parere", "lettera", "preventivo", "verbale", "checklist", "controlla"],
    sicurezza: ["relazione", "lettera", "verbale", "checklist", "controlla", "diffida"],
    lavoro: ["parere", "lettera", "istanza", "preventivo", "checklist", "controlla"],
    avvocato: ["parere", "lettera", "diffida", "istanza", "preventivo", "verbale", "controlla"],
    notaio: ["parere", "lettera", "preventivo", "checklist", "controlla"],
    costruttore: ["preventivo", "lettera", "diffida", "verbale", "istanza", "checklist", "controlla"],
    medico: ["lettera", "verbale", "parere", "checklist", "controlla"],
    privacy: ["parere", "lettera", "istanza", "checklist", "controlla"],
    qualita: ["parere", "lettera", "verbale", "checklist", "controlla"],
    ambiente: ["relazione", "istanza", "lettera", "checklist", "controlla"],
    broker: ["parere", "lettera", "diffida", "checklist", "controlla"],
    finanza: ["parere", "istanza", "lettera", "preventivo", "checklist", "controlla"],
    patrimonio: ["parere", "lettera", "checklist", "controlla"],
    mutui: ["parere", "lettera", "checklist", "controlla"],
    immobiliare: ["parere", "lettera", "preventivo", "checklist", "controlla"],
    azienda: ["parere", "relazione", "lettera", "checklist", "controlla"],
  };
  const AZIONI = {
    relazione: ["📄 Relazione tecnica", "Redigi una RELAZIONE TECNICA completa e pronta da usare per questa pratica (intestazione, premessa, stato dei luoghi, descrizione dell'intervento, riferimenti normativi, conclusioni, luogo/data/firma)."],
    parere: ["⚖️ Parere", "Redigi un PARERE professionale scritto (quesito, fatti, normativa applicabile con articoli, analisi, conclusioni operative, rischi)."],
    lettera: ["✉️ Lettera al cliente", "Redigi una LETTERA AL CLIENTE chiara e cortese che spiega la situazione, cosa serve fare, documenti da fornire, tempi e costi indicativi."],
    istanza: ["🏛️ Istanza / comunicazione all'ente", "Redigi un'ISTANZA o COMUNICAZIONE formale all'ente competente (Comune/SUE, Agenzia, INPS, Genio Civile…) con oggetto, premesse, richiesta, allegati."],
    diffida: ["📮 Sollecito / diffida", "Redigi un SOLLECITO o una DIFFIDA formale (con termine per adempiere e conseguenze), adatta a PEC."],
    preventivo: ["💶 Preventivo / disciplinare", "Redigi un PREVENTIVO e DISCIPLINARE DI INCARICO professionale (prestazioni, fasi, compenso con voci, tempi, condizioni, obblighi del cliente) conforme all'equo compenso."],
    verbale: ["📝 Verbale", "Redigi un VERBALE (sopralluogo, riunione, consegna lavori o assemblea, a seconda della pratica) con data, presenti, constatazioni, decisioni."],
    checklist: ["✅ Checklist documenti", "Prepara la CHECKLIST completa di documenti, verifiche e passaggi necessari per questa pratica, in ordine, con chi li rilascia e tempi tipici."],
    disciplinare: ["📄 Disciplinare tecnico", "Redigi il DISCIPLINARE TECNICO / CAPITOLATO SPECIALE (parte tecnica) per le lavorazioni del computo elencate sotto: per ogni categoria qualità e provenienza dei materiali con norme UNI/EN, modalità di esecuzione, prove e controlli, criteri di misurazione e contabilizzazione, oneri a carico dell'impresa."],
    decidi: ["📋 Aiutami a decidere", "AIUTA IL CLIENTE A DECIDERE tra le strade possibili per questa pratica. 1) Elenca le alternative realistiche (2-4), ognuna con: cosa comporta, costi indicativi (tasse, diritti, onorari, lavori), tempi, rischi e sanzioni, vantaggi e svantaggi. 2) Una TABELLA di confronto in markdown (righe = criteri, colonne = alternative). 3) Un QUESTIONARIO per il cliente di 5-8 domande semplici con risposte a scelta (es. «Ha fretta di vendere? Sì/No») e, per ogni risposta, quale alternativa diventa preferibile. 4) La strada che consiglieresti nel caso più probabile e perché. Linguaggio semplice, dai del lei."],
    insegna: ["🎓 Insegnami", "Fai una LEZIONE a puntate (in tutto 3 puntate) sull'argomento indicato dall'utente o, se non lo indica, sull'argomento principale di questa pratica, per formare un collaboratore dello studio. Ora fai la PUNTATA 1: obiettivo, concetti chiave spiegati semplici con un esempio pratico del nostro lavoro, norme e software da conoscere, errori da evitare. Chiudi con UNA domanda di verifica. Quando l'utente risponde: correggi con gentilezza, spiega l'errore se c'è, e passa alla puntata successiva; dopo la terza fai un riepilogo e suggerisci cosa studiare dopo."],
    piano: ["🧐 Controlla il piano", "Fai l'AVVOCATO DEL DIAVOLO sul piano di questa pratica, come un collega esperto prima di partire: elenca i punti deboli e i rischi (dati mancanti, permessi o vincoli dimenticati, tempi irrealistici, costi sottovalutati, responsabilità, conflitti con altri enti o con il condominio), per ognuno quanto è grave e cosa fare. Poi fai le 5 domande più importanti a cui bisogna rispondere prima di iniziare, in ordine di priorità."],
    consegne: ["📝 Passaggio di consegne", "Scrivi il PASSAGGIO DI CONSEGNE di questa pratica per un collega o un collaboratore che la prende in mano adesso senza aver letto niente: chi è il cliente (usa i segnaposto), cosa vuole, cosa è stato fatto, cosa è stato deciso e perché, documenti già raccolti e mancanti, scadenze, contatti degli enti, prossimi 3 passi con chi li fa, attenzioni particolari. Massimo una pagina, chiaro e ordinato."],
    diagnosi: ["🩺 Diagnosi di un difetto", "Fai una DIAGNOSI GUIDATA del difetto o problema descritto (crepe, umidità, muffe, infiltrazioni, distacchi, cedimenti, impianti): 1) ipotesi di causa in ordine di probabilità con il ragionamento; 2) verifiche da fare per confermare o escludere ognuna (osservazioni, strumenti come fessurimetro, igrometro, termocamera, prove, tempi); 3) quanto è urgente e se c'è pericolo per le persone; 4) interventi possibili per la causa più probabile, con costi indicativi; 5) chi coinvolgere (strutturista, geologo, impiantista). Se mancano informazioni, fai alla fine le 3 domande più utili."],
    lezioni: ["📚 Cosa abbiamo imparato", "La pratica è conclusa o a buon punto: scrivi le LEZIONI IMPARATE per lo studio. Da 3 a 6 righe che iniziano esattamente con «LEZIONE:», ognuna con un insegnamento concreto e riutilizzabile in pratiche simili (cosa ha funzionato, cosa evitare, tempi reali degli enti, documenti che servono sempre, trucchi operativi). Niente dati personali. Prima delle righe LEZIONE scrivi due frasi di sintesi della pratica."],
    sintesi: ["📊 Sintesi per il cliente", "Prepara la SINTESI PER IL CLIENTE: una pagina chiara, cortese, senza sigle (o spiegate), da mandargli. Sezioni: 1) A che punto siamo (2-3 righe); 2) Cosa abbiamo fatto (elenco); 3) Cosa ci serve da lei (documenti e informazioni che mancano, con dove trovarli); 4) Decisioni da prendere (con la nostra raccomandazione in breve); 5) Prossimi passi e scadenze (con date se note); 6) Costi già previsti o da prevedere (solo se noti dalla pratica, senza inventare cifre). Usa i fatti, il faldone, i compiti e le decisioni della pratica. Chiudi con i saluti e {{TECNICO.NOME}}."],
    ricerca: ["🔎 Ricerca su fonti ufficiali", "Fai una RICERCA su fonti primarie e ufficiali sul quesito indicato dall'utente (se non lo indica, sul dubbio principale di questa pratica) e scrivi una NOTA DI RICERCA: 1) Quesito; 2) Risposta in breve (3-5 righe); 3) Analisi punto per punto, con ogni affermazione seguita dalla sua fonte tra parentesi (legge e articolo, decreto, circolare, sentenza, linee guida o FAQ dell'ente: Normattiva, Gazzetta Ufficiale, siti di ministeri, Agenzie, Regione, Comune, ordini professionali); 4) Cosa è certo e cosa è da verificare (es. regolamento comunale, interpretazioni discordanti, norme in arrivo); 5) Fonti consultate: elenco numerato con ente, titolo e data, con il link solo se lo conosci con certezza; 6) Data della ricerca. Non inventare fonti, numeri di articolo o link: se non sei sicuro, scrivilo."],
    decisioni: ["🗺️ Mappa delle decisioni", "Prepara la MAPPA DELLE DECISIONI di questa pratica: le scelte che vanno prese, nell'ordine giusto (prima quelle che bloccano le altre). Una frase di introduzione, poi una riga per ogni decisione nel formato esatto «DECISIONE: <chi decide: cliente oppure id del professionista> | <la decisione, scritta come domanda> | <cosa serve sapere per decidere> | <cosa resta bloccato finché non si decide>». Da 3 a 10 decisioni concrete. Niente altro testo."],
    quale: ["🧭 Quale strumento mi serve?", ""],
    controlla: ["🔍 Controlla documento", "ANALIZZA i documenti allegati alla pratica: riassumi cosa sono, segnala errori, clausole critiche, incongruenze, calcoli sbagliati, scadenze e rischi, e proponi le correzioni puntuali."],
  };
  // ---------- anagrafiche: clienti (rubrica), immobile della pratica, dati del tecnico ----------
  let CL = get("ass_clienti", []);
  const salvaClienti = () => put("ass_clienti", CL);
  const cliente = (id) => CL.find((c) => c.id === id);
  function formCliente(c) {
    c = c || {}; const tp = c.tipo || "privato";
    return `<div class="ass-griglia ass-cli tipo-${tp}"><b>👤 Dati del committente</b>
      <label class="ass-campo"><small>Tipo</small><select data-campo="c.tipo" class="ass-tipo">${TIPI_C.map(([k, l]) => `<option value="${k}"${k === tp ? " selected" : ""}>${l}</option>`).join("")}</select></label>
      ${C_CAMPI.map(([k, l, g]) => `<label class="ass-campo${["cap", "prov"].includes(k) ? " corto" : ""}${g ? " solo-" + g : ""}"><small>${esc(l)}</small>${k === "note" ? `<textarea data-campo="c.note" rows="2">${esc(c.note || "")}</textarea>` : `<input data-campo="c.${k}" type="${k === "email" || k === "pec" ? "email" : k === "tel" ? "tel" : "text"}" value="${esc(c[k] || "")}" autocomplete="off"${k === "cf" || k === "cflegale" ? ' style="text-transform:uppercase"' : ""}>`}</label>`).join("")}</div>`;
  }
  function intestazione(c) {
    if (!c || !c.nome) return "";
    const sede = residenza(c);
    if (c.tipo === "azienda") return [`${c.nome}${c.forma && !c.nome.toLowerCase().includes(c.forma.toLowerCase()) ? " " + c.forma : ""}`, sede && `con sede legale in ${sede}`, c.piva && `P.IVA ${c.piva}`, c.cf && c.cf !== c.piva && `C.F. ${c.cf}`, c.rea && `iscritta ${c.rea}`, c.legalerapp && `in persona del legale rappresentante ${c.legalerapp}${c.cflegale ? ` (C.F. ${c.cflegale})` : ""}`].filter(Boolean).join(", ");
    if (c.tipo === "ente") return [c.nome, sede && `con sede in ${sede}`, c.cf && `C.F. ${c.cf}`, c.legalerapp && `in persona di ${c.legalerapp}`].filter(Boolean).join(", ");
    return [c.nome, c.nascita && `nato/a a ${c.nascita}`, sede && `residente in ${sede}`, c.cf && `C.F. ${c.cf}`].filter(Boolean).join(", ");
  }
  const tecnico = () => get("ass_tecnico", {});
  const residenza = (c) => [c.indirizzo, [c.cap, c.comune].filter(Boolean).join(" "), c.prov ? `(${c.prov})` : ""].filter(Boolean).join(", ").replace(", (", " (");
  // valori che l'IA non vede: scrive {{CHIAVE}} e l'app li compila sul telefono
  function segnaposto(pid) {
    const p = pratica(pid) || {}, c = cliente(p.cliente) || {}, im = p.imm || {}, t = tecnico();
    return {
      "CLIENTE.NOME": [c.nome, "nome e cognome o ragione sociale del committente"], "CLIENTE.CF": [c.cf, "codice fiscale del committente"], "CLIENTE.PIVA": [c.piva, "partita IVA del committente"],
      "CLIENTE.NASCITA": [c.nascita, "luogo e data di nascita del committente"], "CLIENTE.RESIDENZA": [residenza(c), "residenza o sede completa del committente"],
      "CLIENTE.INTESTAZIONE": [intestazione(c), "intestazione completa del committente (nome, nascita o sede, C.F./P.IVA, legale rappresentante)"],
      "CLIENTE.LEGALERAPP": [c.legalerapp, "legale rappresentante del committente"], "CLIENTE.CFLEGALE": [c.cflegale, "codice fiscale del legale rappresentante"],
      "CLIENTE.REA": [c.rea, "iscrizione CCIAA/REA del committente"], "CLIENTE.SDI": [c.sdi, "codice SDI del committente"], "CLIENTE.DOCUMENTO": [c.documento, "documento d'identità del committente"],
      "CLIENTE.NOTE": [c.note, "altre informazioni sul committente"],
      "CLIENTE.TEL": [c.tel, "telefono del committente"], "CLIENTE.EMAIL": [c.email, "email del committente"], "CLIENTE.PEC": [c.pec, "PEC del committente"],
      "IMMOBILE.INDIRIZZO": [im.indirizzo, "indirizzo dell'immobile"], "IMMOBILE.COMUNE": [im.comune, "Comune dell'immobile"],
      "IMMOBILE.CATASTO": [[im.foglio && "foglio " + im.foglio, im.particella && "particella " + im.particella, im.sub && "sub " + im.sub, im.categoria && "cat. " + im.categoria].filter(Boolean).join(", "), "dati catastali dell'immobile"],
      "TECNICO.NOME": [[t.titolo, t.nome].filter(Boolean).join(" "), "titolo, nome e cognome del tecnico"], "TECNICO.ALBO": [t.albo, "ordine/collegio e numero di iscrizione del tecnico"],
      "TECNICO.CF": [t.cf, "codice fiscale del tecnico"], "TECNICO.PIVA": [t.piva, "partita IVA del tecnico"], "TECNICO.STUDIO": [t.studio, "indirizzo dello studio del tecnico"],
      "TECNICO.TEL": [t.tel, "telefono del tecnico"], "TECNICO.EMAIL": [t.email, "email del tecnico"], "TECNICO.PEC": [t.pec, "PEC del tecnico"],
      "DATA.OGGI": [new Date().toLocaleDateString("it-IT"), "data di oggi"],
      ...(window.Geo ? window.Geo.segnaposto(luogoGiusto(p) ? p.luogo : null) : {}),
    };
  }
  const compila = (testo, pid, mid) => { const S = segnaposto(pid), p = pratica(pid); return String(testo).replace(/\{\{\s*([A-Z]+\.[A-Za-z0-9_.]+)\s*\}\}/g, (x, k) => { if (k.startsWith("MOD.") && p && mid) { const r = risolviMod(p, mid, k.slice(4)); return r ? r[0] || `[${r[1]}]` : x; } return S[k] ? S[k][0] || `[${S[k][1]}]` : x; }); };
  // 🎬 v268: finanza (regole fisse, profilo del cliente, clima delle notizie) e regia (contatore, corsia veloce/approfondita, domande prima, prova prima di dire «fatto»)
  // per ogni risposta di un tecnico. La corsia vale solo per la chat semplice di Francesco: non per documenti, corsi, revisioni e lavori automatici.
  function istrNuove(f, opz, domanda, tuttiM) {
    let t = "", pid0 = null;
    try {
      const pid = A.lavoro || A.aperta, p = pratica(pid), fin = !!(window.Finanza && window.Finanza.eFin(f.id)); pid0 = pid;
      t = window.Finanza ? window.Finanza.istruzione(f, pid, domanda) : "";
      if (window.Regia) {
        const sk = get("ass_skip", {}), fermi = [...new Set(Object.entries(sk).filter(([, v]) => v > Date.now()).map(([k]) => String(k).split("|")[0].split("#")[0]).filter((k) => k && k !== "browser"))];
        const u = usoOggi(), ultimoA = ([...(tuttiM || [])].reverse().find((m) => m.r === "a") || {}).t || "", giaChiesto = (tuttiM || []).some((m) => m.r === "a" && String(m.t || "").includes(window.Regia.CHIESTO));
        const chat = !!opz.chatD && !opz.istr && !opz.lungo && !opz.revisione && !opz.sistema && !opz.nogara;
        const scarsi = !!p && !(p.obiettivo && p.obiettivo.t) && !(p.fatti || []).length && !(window.Fatti && window.Fatti.di(p.id).length);
        t += window.Regia.istruzione({ f, pid, domanda: chat ? domanda : "", chat, opz, ultimoA, giaChiesto, fin, profiloMancante: window.Finanza ? window.Finanza.profiloMancante(f, pid) : false, scarsi, uso: { n: u.n, q: u.q, fermi } });
        if (chat) { const c = String(ultimoA).includes(window.Regia.CHIESTO) ? "approfondita" : window.Regia.corsia(domanda, fin); if (opz.corsiaRef) opz.corsiaRef.v = c === "normale" ? "" : c; }
      }
      return pid0 ? maschera(t, pid0) : t; // l'obiettivo e la somma li scrive Francesco a mano: niente nomi all'IA
    } catch (e) { try { problema("regole finanza/regia", e); } catch (e2) { /* ignora */ } return t; }
  }
  function istrAnagrafica(pid) {
    const p = pratica(pid) || {}, im = p.imm || {}, S = segnaposto(pid);
    const pres = Object.entries(S).filter(([, v]) => v[0]).map(([k]) => k), manc = Object.entries(S).filter(([, v]) => !v[0]).map(([k]) => k);
    return `\n\n=== DATI DI COMMITTENTE, IMMOBILE E TECNICO ===
Questi dati sono salvati sul telefono e NON ti vengono mostrati. Nei documenti e nelle risposte non inventarli: scrivi esattamente questi segnaposto e l'app li sostituirà con i dati veri:
${Object.entries(S).map(([k, v]) => `{{${k}}} = ${v[1]}`).join("\n")}
Già compilati dall'utente: ${pres.join(", ") || "nessuno"}. Ancora vuoti (l'app mostrerà "da compilare"): ${manc.join(", ") || "nessuno"}.
${cliente(p.cliente) ? `Il committente è: ${{ privato: "una persona privata", azienda: "un'impresa/società", ente: "un ente o condominio" }[cliente(p.cliente).tipo || "privato"]}${cliente(p.cliente).piva ? " con partita IVA" : ""}. Nelle intestazioni dei documenti usa {{CLIENTE.INTESTAZIONE}}.\n` : ""}${im.comune ? `L'immobile si trova nel Comune di ${im.comune}${im.categoria ? `, categoria catastale ${im.categoria}` : ""}: tienine conto per le regole locali.` : ""}`;
  }
  const dataB = (t) => new Date(t).toLocaleDateString("it-IT", { day: "2-digit", month: "2-digit", year: "2-digit" });
  const oggi = () => new Date().toLocaleDateString("it-IT", { day: "numeric", month: "long", year: "numeric" });

  // ---------- ricerca negli aggiornamenti dell'app ----------
  const radice = (w) => (w.length > 5 ? w.slice(0, -2) : w.length > 4 ? w.slice(0, -1) : w);
  // v376 regola di prestazione: lo stesso testo si scompone UNA volta sola (prima ogni richiesta all'IA rifaceva da capo migliaia di titoli e sintesi e bloccava il telefono); i risultati sono in sola lettura
  const _PAR = new Map(), NPAR = new WeakMap();
  const parole = (t) => { const k = String(t); let r = _PAR.get(k); if (r) return r;
    r = [...new Set(k.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").match(/[a-z0-9./]+/g) || [])].filter((w) => (w.length > 2 || /\d/.test(w)) && !STOP.has(w)).map(radice);
    if (_PAR.size > 30000) _PAR.clear(); _PAR.set(k, r); return r; };
  // v387: scalda la memoria delle parole delle notizie a fette da 8 ms quando l'app è ferma (prima la prima ricerca le scomponeva TUTTE di colpo: 150-300 ms di blocco)
  let _scalda = { n: -1, i: 0, on: false };
  function scaldaNotizie() {
    const L = (state && state.news) || []; if (_scalda.on || _scalda.n === L.length || document.hidden) return;
    _scalda.on = true; _scalda.i = 0; const an = state.anteprime || {};
    const passo = () => {
      if (document.hidden) { _scalda.on = false; return; }
      const t0 = performance.now(); let i = _scalda.i;
      for (; i < L.length && performance.now() - t0 < 8; i++) { const n = L[i]; if (n && !NPAR.get(n)) NPAR.set(n, [parole(n.titolo), parole(`${n.sintesi || ""} ${(an[n.id] || {}).desc || ""}`)]); }
      _scalda.i = i; if (i < L.length) setTimeout(passo, 40); else { _scalda.n = L.length; _scalda.on = false; }
    };
    setTimeout(passo, 0);
  }
  function cerca(domanda) {
    let q = parole(domanda + " " + msgs().filter((m) => m.r === "u").slice(-2).map((m) => m.t).join(" "));
    if (q.length > 18) q = q.slice().sort((x, y) => y.length - x.length).slice(0, 18); // v376: un prompt lungo non deve far girare centinaia di parole su migliaia di notizie
    if (!q.length) return { news: [], atti: [], bandi: [] };
    const f = figura(), ora = Date.now();
    const punti = (testo, pesoTitolo, corpo, og) => {
      // v377: per le notizie le parole si tengono sull'oggetto stesso (nessuna chiave di testo lunga da cercare ogni volta)
      let tk = og && NPAR.get(og); if (!tk && og && _scalda.on) return 0; /* v387: la memoria si sta scaldando a fette: le notizie non ancora pronte contano 0 per qualche secondo, niente blocco */ if (!tk) { tk = [parole(testo), parole((typeof corpo === "function" ? corpo() : corpo) || "")]; if (og) NPAR.set(og, tk); }
      const tt = tk[0], tb = tk[1];
      let s = 0;
      for (const w of q) { if (tt.some((x) => x.startsWith(w) || w.startsWith(x) && x.length > 3)) s += pesoTitolo; else if (tb.some((x) => x.startsWith(w))) s += 1; }
      return s;
    };
    const an = state.anteprime || {};
    const news = state.news.filter((n) => n.nicchia === "edilizia" || !n.nicchia).map((n) => {
      let s = punti(n.titolo, 3, () => `${n.sintesi || ""} ${(an[n.id] || {}).desc || ""}`, n);
      if (!s) return null;
      if ((n.prof || []).some((p) => f.prof.includes(p))) s += 1.5;
      if (n.normativa) s += 1;
      if (n.tipo === "ufficiale") s += 1;
      const eta = (ora - Date.parse(n.pubblicata || n.visto)) / 864e5;
      s += eta < 30 ? 1.5 : eta < 120 ? 0.5 : 0;
      return [s, n];
    }).filter(Boolean).sort((a, b) => b[0] - a[0]).slice(0, 14).map((x) => x[1]);
    const atti = ((state.atti && state.atti.atti) || []).map((a) => [punti(a.titolo, 3, a.descr), a]).filter((x) => x[0] >= 3).sort((a, b) => b[0] - a[0]).slice(0, 5).map((x) => x[1]);
    const vuoleGare = /gar[ae]|band[oi]|appalt|affidament/i.test(domanda);
    const bandi = vuoleGare ? ((state.bandi && state.bandi.bandi) || []).map((b) => [punti(`${b.titolo} ${b.ente || ""}`, 3), b]).filter((x) => x[0] >= 3).sort((a, b) => b[0] - a[0]).slice(0, 5).map((x) => x[1]) : [];
    return { news, atti, bandi };
  }
  function contesto(t) {
    const an = state.anteprime || {}, r = [];
    t.news.forEach((n, i) => {
      const d = (an[n.id] || {}).desc || n.sintesi || "";
      r.push(`[N${i + 1}] ${String(n.pubblicata || n.visto || "").slice(0, 10)} · ${n.fonte_nome || ""}${n.tipo === "ufficiale" ? " (fonte ufficiale)" : ""}\nTitolo: ${n.titolo}\n${d ? "Contenuto: " + d.slice(0, 700) + "\n" : ""}`);
    });
    t.atti.forEach((a, i) => r.push(`[A${i + 1}] ${a.data || ""} · Gazzetta Ufficiale${a.serie ? " (" + a.serie + ")" : ""}\nTitolo: ${a.titolo}\n${a.descr ? "Descrizione: " + a.descr.slice(0, 500) + "\n" : ""}`));
    t.bandi.forEach((b, i) => r.push(`[B${i + 1}] Gara: ${b.titolo} · ${b.ente || ""} · scadenza ${b.scadenza || "?"}${b.importo ? " · importo " + b.importo : ""}`));
    return r.join("\n");
  }
  // ---------- studio associato ----------
  const squadra = (p) => [...new Set([p.fig, ...(p.team || [])])].filter((id) => FIGURE.some((x) => x.id === id));
  // ---------- ecosistema: software della materia, novità della materia, collegamenti ----------
  // software e portali che ogni professionista conosce (gratuiti in grassetto nell'uso: l'app non compra niente)
  const normQ = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  // le notizie recenti della sua materia: professioni collegate alla figura o parole chiave del suo lavoro
  function notizieFigura(f, max = 6, giorni = 30) {
    const ora = Date.now(), parole = (PAROLE[f.id] || []).map(normQ);
    return ((typeof state !== "undefined" && state.news) || []).filter((n) => (n.nicchia || "edilizia") === "edilizia" && ora - Date.parse(n.pubblicata || n.visto || 0) < giorni * 864e5 && ((n.prof || []).some((p) => f.prof.includes(p)) || parole.some((w) => w.length > 3 && normQ(n.titolo).includes(w.trim()))))
      .sort((a, b) => Date.parse(b.pubblicata || b.visto) - Date.parse(a.pubblicata || a.visto)).slice(0, max);
  }
  const notizieFiguraLarga = (f, max) => { const L = notizieFigura(f, max, 30); return L.length >= 3 ? L : notizieFigura(f, max, 120); };
  const videoFigura = (f) => ((typeof state !== "undefined" && state.news) || []).filter((n) => n.tipo === "video" && (n.prof || []).some((p) => f.prof.includes(p)) && Date.now() - Date.parse(n.pubblicata || n.visto || 0) < 180 * 864e5).sort((a, b) => Date.parse(b.pubblicata || b.visto) - Date.parse(a.pubblicata || a.visto)).slice(0, 4);
  window.notizieFigura = (id) => notizieFiguraLarga(FIGURE.find((x) => x.id === id) || FIGURE[0], 6);
  // esperienza dello studio: lezioni imparate dalle pratiche, riusate nelle pratiche simili
  // 🎯 FIDUCIA (idea «continuous-learning» di ECC): ogni voce ha un voto da 0 a 1 che sale quando si dimostra giusta e scende quando la correggi.
  // Quelle sotto 0,3 non si usano più; sotto 0,6 i tecnici le trattano «da confermare»; da 0,8 in su le lezioni diventano procedure dello studio.
  const fidDi = (v) => v.fid != null ? v.fid : v.fig ? 0.5 : 0.9;
  const pallFid = (v) => { const n = Math.round(fidDi(v) * 5); return `<span class="ass-fid" title="Fiducia ${Math.round(fidDi(v) * 100)}%">${"●".repeat(n)}${"○".repeat(5 - n)}</span>`; };
  const lezioniDi = (f) => get("ass_lezioni", []).filter((x) => (x.fig === f.id || (x.team || []).includes(f.id)) && fidDi(x) >= 0.3).sort((a, b) => fidDi(a) - fidDi(b) || a.d - b.d).slice(-10);
  // una lezione confermata più volte diventa una procedura del cervello, letta da tutti i tecnici
  function promuoviLezioni() {
    const L = get("ass_lezioni", []), fatte = [];
    L.forEach((x) => { if (!x.promossa && fidDi(x) >= 0.8) { const tit = x.t.replace(/[.:;,].*$/, "").split(/\s+/).slice(0, 8).join(" "); const r = scriviCervello("procedura", tit || "Lezione confermata", x.t, x.fig, x.pid); if (r) { r.v.fid = 0.8; r.v.daLez = true; const C = cervello(), i = C.findIndex((v) => v.id === r.v.id); if (i >= 0) { C[i] = r.v; put("ass_cervello", C); } } x.promossa = Date.now(); fatte.push(tit); } });
    if (fatte.length) put("ass_lezioni", L); return fatte;
  }
  // ---------- 🧠 CERVELLO DELLO STUDIO: memoria comune (regole, decisioni, procedure) che tutti i tecnici leggono e scrivono ----------
  const cervello = () => get("ass_cervello", []);
  const nTit = (t) => normQ(t).replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
  const paroleDi = (t) => new Set(nTit(t).split(" ").filter((w) => w.length > 3));
  let ultimaQ = "";
  // ⚖️ v207: fatti con la data: ogni voce è «valida dal… al…»; quella sostituita resta in archivio con la data di fine
  function archiviaC(voci, perche) { if (!voci.length) return; put("ass_cervello_arch", [...get("ass_cervello_arch", []), ...voci.map((v) => Object.assign({}, v, { arch: Date.now(), dal: v.dal || v.agg || v.d, al: Date.now(), perche }))].slice(-200)); }
  // un tecnico scrive nel cervello: stesso titolo nella stessa sezione = aggiorna la voce (la vecchia va in archivio)
  function scriviCervello(sez, tit, t, fig, pid) {
    sez = String(sez || "").toLowerCase().trim(); if (!SEZ_C[sez]) sez = /proced/.test(sez) ? "procedura" : /decis/.test(sez) ? "decisione" : /regol/.test(sez) ? "regola" : ""; if (!sez || !tit || !t) return null;
    const L = cervello(), k = nTit(tit), i = L.findIndex((v) => v.sez === sez && nTit(v.tit) === k);
    if (i >= 0) { if (nTit(L[i].t) === nTit(t)) { if (fig) { L[i].fid = Math.min(0.9, fidDi(L[i]) + 0.1); L[i].conf = (L[i].conf || 0) + 1; put("ass_cervello", L); } return null; } archiviaC([L[i]], "aggiornata"); L[i] = Object.assign({}, L[i], { t, fig, agg: Date.now(), dal: Date.now(), pid: pid || L[i].pid }); put("ass_cervello", L); return { v: L[i], nuova: false }; }
    const v = { id: nuovoId(), sez, tit: String(tit).slice(0, 80), t: String(t).slice(0, 600), fig, pid, d: Date.now(), agg: Date.now(), dal: Date.now(), fid: fig ? 0.5 : 0.9 };
    L.push(v); put("ass_cervello", L.slice(-150)); return { v, nuova: true };
  }
  // cosa legge il tecnico prima di rispondere: l'indice di tutto + il testo solo delle voci che servono adesso
  function istrCervello(f, pid) {
    const L = cervello(); if (!L.length) return `\n\n=== CERVELLO DELLO STUDIO ===\nÈ la memoria comune dello studio ed è ancora vuota.${regolaScrivi}`;
    const q = paroleDi(ultimaQ), punti = (v) => [...paroleDi(v.tit + " " + v.t)].filter((w) => q.has(w)).length + (v.fig === f.id ? 1 : 0);
    const valide = L.filter((v) => fidDi(v) >= 0.3); // quelle bocciate non si usano più
    const regole = valide.filter((v) => v.sez === "regola").sort((a, b) => fidDi(a) - fidDi(b) || a.agg - b.agg).slice(-12);
    const altre = valide.filter((v) => v.sez !== "regola").map((v) => ({ v, p: punti(v) })).filter((x) => x.p > (x.v.fig === f.id ? 1 : 0)).sort((a, b) => b.p - a.p || fidDi(b.v) - fidDi(a.v) || b.v.agg - a.v.agg).slice(0, 6).map((x) => x.v);
    const riga = (v) => `- [${SEZ_C[v.sez][2]}, valida dal ${new Date(v.dal || v.agg || v.d).toLocaleDateString("it-IT")}${fidDi(v) < 0.6 ? ", DA CONFERMARE: usala con prudenza e dillo" : fidDi(v) >= 0.8 ? ", confermata" : ""}] ${v.tit}: ${v.t.slice(0, 400)}`;
    const indice = Object.keys(SEZ_C).map((s) => { const T = L.filter((v) => v.sez === s); return T.length ? `${SEZ_C[s][1]}: ${T.slice(-25).map((v) => v.tit).join(" · ")}` : ""; }).filter(Boolean).join("\n");
    return maschera(`\n\n=== CERVELLO DELLO STUDIO (memoria comune di tutti i colleghi: prevale sulle tue abitudini, ma non sulle norme) ===\nINDICE (titoli di tutto quello che lo studio ha deciso e imparato):\n${indice}${regole.length || altre.length ? "\nVOCI DA SEGUIRE ADESSO:\n" + [...regole, ...altre].map(riga).join("\n") : ""}${regolaScrivi}`, pid);
  }
  const regolaScrivi = `\nSe nella conversazione emerge qualcosa che vale per TUTTO lo studio e anche per altre pratiche (una regola di lavoro del titolare, una decisione su come fare le cose, una procedura passo passo che ha funzionato), aggiungi in fondo al massimo 2 righe separate così:\nCERVELLO: regola|decisione|procedura | <titolo breve, max 8 parole> | <testo chiaro, max 60 parole>\nPer aggiornare una voce dell'indice riusa lo stesso titolo. Non metterci i fatti della singola pratica (quelli vanno in FATTO:) né nomi o dati personali.`;
  function estraiCervello(testo, fig, pid) {
    const fatte = []; const t2 = String(testo).replace(/^\s*\**CERVELLO:?\**\s*([a-zà-ù]+)\s*\|\s*([^|\n]+?)\s*\|\s*(.+)$/gim, (x, sez, tit, t) => { if (fatte.length < 2) { const r = scriviCervello(sez, tit.replace(/\*\*/g, "").trim(), t.replace(/\*\*/g, "").trim(), fig, pid); if (r) fatte.push(r); } return ""; }).trim();
    return fatte.length ? t2 + `\n\n🧠 **Nel cervello dello studio:** ${fatte.map((r) => `${SEZ_C[r.v.sez][2]} «${r.v.tit}»${r.nuova ? "" : " (aggiornata)"}`).join("; ")}` : t2;
  }
  // 🌱 Giardiniere: una volta a settimana unisce i doppioni, archivia le voci superate e riscrive quelle poco chiare (1 richiesta all'IA)
  async function giardiniere(forza) {
    const st = get("ass_giardiniere", {}), L = cervello();
    if (A.giardino || !haIA() || (!forza && (L.length < 3 || Date.now() - (st.ultimo || 0) < 7 * 864e5))) return;
    A.giardino = true; if (forza) aggiorna();
    try {
      const elenco = L.map((v) => ({ id: v.id, sez: v.sez, tit: v.tit, t: v.t, data: new Date(v.agg || v.d).toISOString().slice(0, 10) }));
      const r = await rispondi(JSON.stringify(elenco), { leggero: true, senzaStoria: true, sistema: `Sei il GIARDINIERE del cervello di uno studio tecnico multidisciplinare: lo tieni pulito e aggiornato. Ricevi le voci (regole, decisioni, procedure). Fai solo questo:\n1) UNISCI le voci doppie o che dicono la stessa cosa in una sola voce chiara;\n2) se due voci si contraddicono vale la più RECENTE: l'altra è SUPERATA;\n3) RISCRIVI solo le voci confuse o troppo lunghe (max 60 parole), senza cambiarne il senso.\nNon inventare niente, non aggiungere voci nuove, non toccare le voci che vanno bene. Rispondi SOLO con JSON:\n{"unisci":[{"ids":["id1","id2"],"sez":"regola|decisione|procedura","tit":"titolo","t":"testo unito"}],"superate":[{"id":"id","perche":"max 12 parole"}],"riscrivi":[{"id":"id","tit":"titolo","t":"testo"}],"nota":"una frase su cosa hai fatto"}\nSe va tutto bene: liste vuote e nota "Tutto in ordine".` });
      const j = jsonOk(r.testo);
      let V = cervello(); const fatto = [];
      (j.unisci || []).forEach((u) => { const ids = (u.ids || []).filter((id) => V.some((v) => v.id === id)); if (ids.length < 2 || !u.t) return; const vecchie = V.filter((v) => ids.includes(v.id)); archiviaC(vecchie, "unita ad altre"); V = V.filter((v) => !ids.includes(v.id)); V.push({ id: nuovoId(), sez: SEZ_C[u.sez] ? u.sez : vecchie[0].sez, tit: String(u.tit || vecchie[0].tit).slice(0, 80), t: String(u.t).slice(0, 600), fig: vecchie[vecchie.length - 1].fig, d: Math.min(...vecchie.map((v) => v.d)), agg: Date.now(), giard: true }); fatto.push(`unite ${ids.length} voci in «${String(u.tit || vecchie[0].tit).slice(0, 60)}»`); });
      (j.superate || []).forEach((s) => { const v = V.find((x) => x.id === s.id); if (!v) return; archiviaC([v], "superata: " + String(s.perche || "").slice(0, 100)); V = V.filter((x) => x.id !== s.id); fatto.push(`archiviata «${v.tit}»`); });
      (j.riscrivi || []).forEach((w) => { const v = V.find((x) => x.id === w.id); if (!v || !w.t) return; archiviaC([v], "riscritta"); Object.assign(v, { tit: String(w.tit || v.tit).slice(0, 80), t: String(w.t).slice(0, 600), agg: Date.now(), giard: true }); fatto.push(`riscritta «${v.tit}»`); });
      // voci con fiducia bassissima da più di 2 settimane: in archivio
      V.filter((v) => fidDi(v) < 0.3 && Date.now() - (v.agg || v.d) > 14 * 864e5).forEach((v) => { archiviaC([v], "fiducia troppo bassa"); V = V.filter((x) => x !== v); fatto.push(`archiviata «${v.tit}» (fiducia bassa)`); });
      put("ass_cervello", V);
      promuoviLezioni().forEach((tt) => fatto.push(`lezione promossa a procedura: «${tt}»`));
      put("ass_giardiniere", { ultimo: Date.now(), log: [{ d: Date.now(), t: fatto.length ? fatto.join("; ") : String(j.nota || "Tutto in ordine").slice(0, 200) }, ...(st.log || [])].slice(0, 20) });
    } catch (e) { put("ass_giardiniere", Object.assign({}, st, { ultimo: Date.now() - 6 * 864e5, errore: e.message })); problema("Giardiniere del cervello", e); }
    A.giardino = false; aggiorna();
  }
  function renderCervello() {
    const L = cervello(), s = A.cSez || "regola", st = get("ass_giardiniere", {}), quando = (d) => new Date(d).toLocaleDateString("it-IT", { day: "numeric", month: "short" });
    const lez = get("ass_lezioni", []), cli = CL.filter((c) => (c.profilo || []).length);
    const conta = { comuni: Object.keys(get("ass_comuni", {})).length, regola: L.filter((v) => v.sez === "regola").length, decisione: L.filter((v) => v.sez === "decisione").length, procedura: L.filter((v) => v.sez === "procedura").length, clienti: cli.length, esperienza: lez.length, archivio: get("ass_cervello_arch", []).length };
    const tab = (k, ic, nome) => `<button class="chip${s === k ? " on" : ""}" data-ass-csez="${k}">${ic} ${nome}${conta[k] ? ` <small>${conta[k]}</small>` : ""}</button>`;
    let h = `<div class="ass-studio ass-cerv"><div class="ass-st-top"><b>🧠 Cervello dello studio</b><button class="pop-btn" data-ass-cnuova>＋ Aggiungi</button></div>
      <p class="ass-nota">La memoria comune di tutti i tecnici: prima di rispondere leggono l'indice e le voci che servono, e quando decidete o imparate qualcosa di valido per tutto lo studio lo scrivono qui da soli. Ogni voce ha una fiducia (●●●○○): con 👍 sale, con 👎 scende; le voci bocciate non si usano più e le lezioni confermate diventano procedure.</p>${pannelloObiettivi()}${pannelloTraguardi()}
      ${pannelloCervelli()}<div class="ass-fig">${tab("regola", "📏", "Regole")}${tab("decisione", "✅", "Decisioni")}${tab("procedura", "🧭", "Procedure")}${tab("comuni", "🏛️", "Comuni")}${tab("clienti", "👤", "Clienti")}${tab("esperienza", "📚", "Esperienza")}${tab("archivio", "🗄️", "Archivio")}</div>`;
    if (A.cNuova) { const v = A.cNuova.id ? L.find((x) => x.id === A.cNuova.id) || {} : {}; h += `<div class="ass-nuova"><label class="ass-campo"><small>Tipo</small><select id="ass-c-sez">${Object.entries(SEZ_C).map(([k, x]) => `<option value="${k}"${(v.sez || (SEZ_C[s] ? s : "regola")) === k ? " selected" : ""}>${x[0]} ${x[2]}</option>`).join("")}</select></label><label class="ass-campo"><small>Titolo</small><input id="ass-c-tit" type="text" value="${esc(v.tit || "")}" placeholder="es. Prezzario da usare nei computi" autocomplete="off"></label><label class="ass-campo"><small>Cosa devono sapere i tecnici</small><textarea id="ass-c-t" rows="4" placeholder="es. Nei computi usiamo sempre il prezzario della Regione Campania 2026.">${esc(v.t || "")}</textarea></label><button class="pop-btn" data-ass-csalva>Salva</button><button class="mini" data-ass-cannulla>Annulla</button></div>`; }
    if (SEZ_C[s]) {
      const T = L.filter((v) => v.sez === s).sort((a, b) => b.agg - a.agg);
      h += T.length ? T.map((v) => `<div class="ass-cvoce"><b>${SEZ_C[s][0]} ${esc(v.tit)}</b><p>${esc(v.t)}</p><small>${v.giard ? "🌱 sistemata dal Giardiniere" : v.fig ? `${(FIGURE.find((x) => x.id === v.fig) || {}).ic || ""} scritta da ${esc(nomeFig(v.fig))}` : "scritta da te"} · valida dal ${quando(v.dal || v.agg || v.d)}${v.pid && pratica(v.pid) ? ` · <button class="mini" data-ass-apri="${v.pid}">📁 ${esc(pratica(v.pid).titolo.slice(0, 40))}</button>` : ""} <button class="mini" data-ass-cmod="${v.id}">✏️</button><button class="mini" data-ass-cdel="${v.id}" aria-label="Elimina">🗑️</button></small><small class="ass-fidr">${pallFid(v)} ${fidDi(v) < 0.6 ? "da confermare" : fidDi(v) >= 0.8 ? "confermata" : "fiducia media"}${v.daLez ? " · nata da una lezione confermata" : ""} <button class="mini" data-ass-cfid="${v.id}|su" title="È giusta: la fiducia sale">👍</button><button class="mini" data-ass-cfid="${v.id}|giu" title="È sbagliata: la fiducia scende">👎</button></small></div>`).join("")
        : `<div class="ass-vuoto"><p>Ancora nessuna ${SEZ_C[s][2].toLowerCase()}. Le scrivono i tecnici mentre lavorate, oppure tocca <b>＋ Aggiungi</b>.</p></div>`;
    } else if (s === "comuni") {
      h += renderComuni();
    } else if (s === "clienti") {
      h += cli.length ? cli.map((c) => `<div class="ass-cvoce"><b>👤 ${esc(c.nome || "Cliente")}</b><p>${c.profilo.slice(-8).map((x) => "• " + esc(x.t)).join("<br>")}</p></div>`).join("") : `<div class="ass-vuoto"><p>Quando i tecnici scoprono abitudini o preferenze di un cliente, le trovi qui.</p></div>`;
    } else if (s === "esperienza") {
      h += lez.length ? lez.slice().reverse().slice(0, 40).map((x) => `<div class="ass-cvoce${fidDi(x) < 0.3 ? " vecchia" : ""}"><p>📚 ${esc(x.t)}</p><small>${esc(nomeFig(x.fig))}${pratica(x.pid) ? " · " + esc(pratica(x.pid).titolo.slice(0, 40)) : ""}</small><small class="ass-fidr">${pallFid(x)} ${x.promossa ? "diventata una procedura dello studio" : fidDi(x) < 0.3 ? "bocciata: i tecnici non la usano più" : fidDi(x) < 0.6 ? "da confermare" : "fiducia buona"} <button class="mini" data-ass-lfid="${x.d}|su" title="È giusta: la fiducia sale">👍</button><button class="mini" data-ass-lfid="${x.d}|giu" title="È sbagliata: la fiducia scende">👎</button></small></div>`).join("") : `<div class="ass-vuoto"><p>Le lezioni imparate dalle pratiche chiuse compaiono qui.</p></div>`;
    } else {
      const R = get("ass_cervello_arch", []).slice().reverse().slice(0, 40);
      h += R.length ? R.map((v, i) => `<div class="ass-cvoce vecchia"><b>${(SEZ_C[v.sez] || ["•"])[0]} ${esc(v.tit)}</b><p>${esc(v.t)}</p><small>${esc(v.perche || "")} · ${v.dal ? `valeva dal ${quando(v.dal)} al ${quando(v.al || v.arch)}` : quando(v.arch)} <button class="mini" data-ass-crip="${R.length - 1 - i}">↩️ Rimetti</button></small></div>`).join("") : `<div class="ass-vuoto"><p>Qui finiscono le versioni vecchie, i doppioni uniti e le voci superate: niente si perde.</p></div>`;
    }
    h += `<div class="ass-giard"><b>🌱 Giardiniere</b> <small>${A.giardino ? "sta sistemando il cervello…" : st.ultimo ? `ultimo giro ${quando(st.ultimo)}, il prossimo tra ${Math.max(0, 7 - Math.floor((Date.now() - st.ultimo) / 864e5))} giorni` : "passa da solo una volta a settimana"}</small>${(st.log || []).length ? `<small class="ass-nota">${quando(st.log[0].d)}: ${esc(st.log[0].t)}</small>` : ""}<button class="mini" data-ass-giard${A.giardino || L.length < 2 ? " disabled" : ""}>🌱 Sistema adesso (1 richiesta)</button></div></div>`;
    return h;
  }
  // ---------- 🟢 PALLINI DI STATO: chi lavora, chi ha finito, chi aspetta una tua risposta ----------
  function chiedeAte(m) { if (!m || m.r !== "a") return false; if (m.req) return m.req.stato === "attesa" && !m.req.auto; if (m.doc || m.verbale) return false;
    const corpo = String(m.t || "").split("\n").filter((r) => !/^\s*[*_]*\s*(✅|📌|❓|💡|♻️|🧠|📚|🆕)|da verificare|su cosa mi baso/i.test(r)).join("\n").trim(); return /\?/.test(corpo.slice(-350)); }
  function statoTecnici(soloPid) {
    const S = {}, metti = (fid, s, pid) => { if (!fid) return; const x = S[fid]; if (!x || STATI[s][1] < STATI[x.s][1]) S[fid] = { s, pid, n: (x && x.s === s ? x.n : 0) + 1 }; else if (x.s === s) x.n++; };
    if (A.attesa && A.figLav && (!soloPid || A.inPratica === soloPid)) metti(A.figLav, "lav", A.inPratica);
    (A.coda || []).forEach((j) => { if (!soloPid || j.pid === soloPid) metti(j.opz && j.opz.fig, "coda", j.pid); });
    PR.filter((p) => p.stato === "aperta" && (!soloPid || p.id === soloPid)).forEach((p) => {
      const M = msgsDi(p.id); let k = M.length - 1; while (k >= 0 && M[k].r !== "a" && M[k].r !== "u") k--; const m = M[k]; if (!m || m.r !== "a") return;
      if (chiedeAte(m)) metti(m.fig, "attesa", p.id); else if (p.id !== A.aperta && (m.d || 0) > (p.visto || 0)) metti(m.fig, "leggi", p.id);
    });
    return S;
  }
  const pallino = (s) => `<i class="ass-dot ${s}" title="${STATI[s][0]}"></i>`;
  function pannelloSquadraStato() {
    const S = statoTecnici(), cnt = { lav: 0, coda: 0, attesa: 0, leggi: 0 }; Object.values(S).forEach((x) => cnt[x.s]++);
    const lib = FIGURE.length - Object.keys(S).length;
    const sintesi = [cnt.lav ? `${pallino("lav")} ${cnt.lav} al lavoro` : "", cnt.coda ? `${pallino("coda")} ${cnt.coda} in coda` : "", cnt.attesa ? `${pallino("attesa")} <b>${cnt.attesa} aspett${cnt.attesa === 1 ? "a" : "ano"} te</b>` : "", cnt.leggi ? `${pallino("leggi")} ${cnt.leggi} da leggere` : "", `${pallino("libero")} ${lib} liber${lib === 1 ? "o" : "i"}`].filter(Boolean).join(" · ");
    const L = FIGURE.slice().sort((a, b) => STATI[(S[a.id] || { s: "libero" }).s][1] - STATI[(S[b.id] || { s: "libero" }).s][1]);
    const vis = A.squadraTutti ? L : L.filter((f) => S[f.id]);
    return `<div class="ass-stati"><button class="ass-stati-top" data-ass-squadratog><span>👥 ${sintesi}</span><small>${A.squadraTutti ? "Chiudi" : "Vedi tutti"}</small></button>${vis.length ? `<div class="ass-stati-g">${vis.map((f) => { const x = S[f.id] || { s: "libero" }; return `<button class="ass-stato ${x.s}" ${x.pid ? `data-ass-apri="${x.pid}"` : `data-ass-fig="${f.id}"`} title="${esc(f.nome)}: ${STATI[x.s][0]}${x.pid && pratica(x.pid) ? " in «" + esc(pratica(x.pid).titolo) + "»" : ""}"><span>${f.ic}${pallino(x.s)}</span><small>${esc(f.nome.split(/[ (/]/)[0])}</small></button>`; }).join("")}</div>` : ""}</div>`;
  }
  function striscia(p) {
    const S = statoTecnici(p.id), T = squadra(p); if (!T.length) return "";
    return `<div class="ass-stati ass-stati-p">${T.map((id) => { const f = FIGURE.find((x) => x.id === id); if (!f) return ""; const x = S[id] || { s: "libero" }; return `<span class="ass-stato-p ${x.s}" title="${esc(f.nome)}: ${STATI[x.s][0]}">${f.ic}${pallino(x.s)}<small>${STATI[x.s][0]}</small></span>`; }).join("")}</div>`;
  }
  function aggiornamentoFigura(f) {
    const N = notizieFiguraLarga(f, 6), imp = competenze().filter((c) => c.fig === f.id).slice(0, 4);
    return `\n\n=== SEMPRE AGGIORNATO ===
Sei un professionista giovane, preparato e intraprendente: fai formazione continua (crediti del tuo ordine), segui ogni giorno le novità della tua materia, impari subito nuovi software e procedure e li proponi allo studio quando fanno risparmiare tempo o soldi. Sai usare questi software e portali: ${(SOFTWARE[f.id] || []).join("; ")}. Quando servono, indica quale usare e il passaggio concreto, preferendo quelli gratuiti.${N.length ? `\nUltime novità della tua materia (se una cambia la risposta, dillo e spiega cosa cambia): ${N.map((n) => `${String(n.pubblicata || n.visto || "").slice(5, 10).split("-").reverse().join("/")} ${n.titolo} (${n.fonte_nome || ""})`).join(" | ")}` : ""}${imp.length ? `\nNovità che lo studio sta ancora imparando: ${imp.map((c) => c.t).join(" | ")}` : ""}${appreseDi(f.id).length ? `\nCompetenze che hai studiato da solo (verificate sul web, usale quando servono): ${appreseDi(f.id).map((c) => `${c.nome}: ${c.t}`).join(" | ")}` : ""}${studioDi(f.id).length ? `\nCose che hai studiato nelle ultime settimane (aggiornamento quotidiano dello studio, sono più recenti di quello che sai: se riguardano la domanda, usale e citale): ${studioDi(f.id).map((x) => `${x.g} ${x.t}${x.fonte ? " (" + x.fonte + ")" : ""}`).join(" | ")}` : ""}${lezioniDi(f).length ? `\nEsperienza dello studio (lezioni imparate da pratiche passate, usale quando sono pertinenti): ${lezioniDi(f).map((x) => x.t).join(" | ")}` : ""}`;
  }
  function istrStudio(f) {
    const p = pratica(A.lavoro || A.aperta); if (!p) return "";
    const altri = FIGURE.filter((x) => x.id !== f.id), clm = cliente(p.cliente) || {};
    const mem = (p.fatti || []).length || (clm.profilo || []).length || (clm.amico || {}).t ? maschera(`\n\n=== MEMORIA DEL FASCICOLO (fatti già accertati: usali, non richiederli) ===\n${(p.fatti || []).slice(-30).map((x) => "- " + x.t).join("\n")}${(clm.profilo || []).length ? "\nSul cliente (anche da altre pratiche): " + clm.profilo.slice(-15).map((x) => x.t).join("; ") : ""}${(clm.amico || {}).t ? "\nL'amico di fiducia del cliente (studio del " + new Date(clm.amico.d).toLocaleDateString("it-IT") + ") ha notato: " + String(clm.amico.t).replace(/\*\*/g, "").split(/Come ci ho ragionato/i)[0].replace(/\s+/g, " ").slice(0, 700) : ""}${(p.note || "").trim() ? "\nNote della pratica: " + p.note.trim().slice(-1500) : ""}`, p.id) : "";
    return (p.notaNorme ? `\n\nNORME DA AGGIORNARE NEL DOCUMENTO (verificate oggi, prevalgono su quello che sai): ${p.notaNorme}\nRiscrivi il documento completo con i riferimenti corretti e, dove una norma è cambiata, applica la regola nuova; in una «NOTA PER TE» elenca cosa hai cambiato.` : "") + aggiornamentoFigura(f) + istrSera(p) + luogoIA(p) + istrCervello(f, p.id) + istrSquadra(p) + istrScheda(f) + istrPersDi(f) + istrFaldone(p) + `\n\nOPPORTUNITÀ: tu sei un professionista aggiornato che cerca sempre la soluzione migliore per il cliente (spendere meno, guadagnare di più, fare prima, ridurre i rischi). Se tra le NOVITÀ, gli ATTI o i BANDI forniti ce n'è uno recente che in QUESTO caso permette di farlo (bando o contributo aperto, detrazione, semplificazione, proroga, nuova legge o circolare applicabile), scrivilo in apertura con una riga «💡 Opportunità:» citando [Nx]/[Ax] e cosa fare subito; se non ce ne sono, non scrivere niente. Non inventare opportunità senza una fonte.\n\nFONTI E INCOGNITE: nelle risposte tecniche (norme, calcoli, pratiche, scadenze; NON nei documenti da consegnare) chiudi con due righe brevi: «📌 Su cosa mi baso:» (norme, dati della pratica, fonti dello studio) e «❓ Da verificare:» (cosa non hai potuto controllare: regolamenti locali, dati mancanti, interpretazioni incerte).` + `\n\n=== STUDIO ASSOCIATO ===
Sei il professionista "${f.nome}" e lavori in uno studio multidisciplinare con le porte aperte: ogni collega è nella sua stanza e lo chiami al volo. Non usare nomi di persona. Colleghi (id: competenze): ${altri.map((x) => `${x.id} = ${x.nome} (${x.comp || ""})`).join("; ")}. Già coinvolti in questa pratica: ${squadra(p).map((id) => (FIGURE.find((x) => x.id === id) || {}).nome).join(", ")}.
Nella conversazione le risposte dei colleghi sono precedute dal loro nome tra parentesi quadre: tienine conto, completale e se non sei d'accordo dillo con garbo.
Se nella questione c'è un aspetto IMPORTANTE di competenza di un collega (un rischio, un adempimento, un'opportunità, un costo), non risolverlo al posto suo: chiamalo come faresti dalla tua stanza, con una frase naturale nel testo (es. "Su questo sento subito l'avvocato"), e in fondo alla risposta aggiungi una riga separata esattamente così
COINVOLGI: <id del collega> | <la domanda precisa che gli fai, massimo 25 parole>
I colleghi chiamati rispondono subito qui sotto, uno dopo l'altro.
Se negli aggiornamenti o in quello che sai c'è una NUOVA app, software, portale, servizio telematico o modello ufficiale utile al tuo lavoro che lo studio dovrebbe imparare a usare, segnalalo con una riga separata in fondo: NUOVA COMPETENZA: <nome> | <a cosa serve, max 15 parole>. Non segnalare come nuove le competenze che hai già (strumenti del tuo elenco e NOVITÀ OPERATIVE VERIFICATE). Se la procedura per arrivare in fondo richiede più professionisti (es. una successione: notaio, CAF, geometra, avvocato; un'assunzione urgente per un cantiere: consulente del lavoro, medico competente, sicurezza) chiama tutti quelli davvero necessari, al massimo 3 righe; non chiamare chi ha già risposto sullo stesso punto.
${elencoCalcoli(f)}
DOCUMENTI: quando hai capito quale documento dello studio serve, aggiungi in fondo una riga DOCUMENTO: <id del modello> (l'app chiederà all'utente se prepararlo con i dati del fascicolo). Modelli disponibili: ${Object.entries(MOD()).filter(([k, m]) => (m.per || []).includes(f.id) && m.sez).map(([k, m]) => k + " (" + m.nome + ")").join("; ")}.
MEMORIA (OBBLIGATORIA, l'app salva solo quello che scrivi così): quando il cliente si presenta, conferisce un incarico o descrive il suo problema, nella tua risposta scrivi SEMPRE in fondo almeno una riga FATTO: con il problema e cosa chiede (es. «FATTO: chiede sanatoria della veranda per poter vendere la casa»). Inoltre, se nella conversazione emergono fatti IMPORTANTI e stabili della pratica (situazione dell'immobile, scelte del cliente, scadenze, importi, vincoli, documenti già consegnati) aggiungi in fondo da 1 a 3 righe così: FATTO: <fatto in massimo 20 parole>. Per abitudini o preferenze del cliente utili anche in altre pratiche usa: FATTO CLIENTE: <fatto>. Non ripetere fatti già in memoria. Usa i segnaposto, mai nomi o codici fiscali.${mem}`;
  }
  const estraiCoinv = (t) => { const c = []; const testo = String(t).replace(/^\s*\**COINVOLGI:?\**\s*([a-z_]+)\s*[|–-]\s*(.+)$/gim, (x, id, mot) => { if (FIGURE.some((f) => f.id === id.toLowerCase())) c.push({ id: id.toLowerCase(), m: mot.trim().slice(0, 220) }); return ""; }).trim(); return { testo, c: c.slice(0, 3) }; };
  // ---------- competenze apprese: novità operative verificate (portali, app, procedure) ----------
  const NOVITA_OPERATIVE = [
    { per: ["ingegnere", "finanza", "commercialista", "perito", "ambiente", "sicurezza"], data: "30/11/2026", fonte: "GSE, assistenza clienti (FAQ portale CDS)",
      t: "Portale GSE CDS (Certificazione della sostenibilità): conferimento e revoca delle deleghe solo nella sezione \"Delega\" del portale, a cura del legale rappresentante con SPID. Se il firmatario indicato è un delegato, il sistema controlla che esista una delega in stato \"ATTIVA\", altrimenti blocca l'invio. Per le nuove richieste e le nuove versioni di richieste esistenti non si usa più la delega cartacea. Stessa logica già in uso su altri portali GSE (FER-X, Transizione 5.0/iperammortamento). L'associazione con PIN nell'Area Clienti GSE serve a operare per conto dell'operatore ma NON dà il potere di firma." },
    { per: ["commercialista", "caf", "lavoro", "finanza", "geometra"], data: "08/12/2025", fonte: "Agenzia delle Entrate, provv. 7/8/2025 (D.Lgs. 1/2024 art. 21)",
      t: "Delega unica ai servizi online di Agenzia delle Entrate e Agenzia Entrate-Riscossione: si conferisce a un massimo di due intermediari, con comunicazione digitale; le deleghe precedenti restano valide fino alla loro scadenza e comunque non oltre il 28/02/2027; conferendo la nuova delega allo stesso intermediario quelle vecchie si revocano." },
    { per: ["geometra", "caf", "commercialista", "notaio", "perito"], data: "01/12/2026", fonte: "MEF, notizie di stampa (ItaliaOggi, Fiscomania) sulla piattaforma IMU precompilata",
      t: "IMU precompilata: la piattaforma digitale del MEF è pronta e debutta con il SALDO IMU di dicembre 2027 (non con l'acconto di giugno 2027). Il contribuente vedrà gli immobili collegati al suo codice fiscale, sceglierà esenzioni e riduzioni a cui ha diritto, troverà l'importo calcolato (precompilata modificabile) e pagherà con F24 o con il codice PagoPA/QR, con avviso sull'app IO. La precompilata si basa sulle banche dati (catasto, titolarità): rendite, categorie, quote di possesso e intestazioni non aggiornate producono importi sbagliati, quindi conviene verificare in anticipo visure e planimetrie e correggere con DOCFA/voltura. Fino ad allora (saldo dicembre 2026 e acconto giugno 2027) si calcola e si versa con le modalità ordinarie (F24). La dichiarazione IMU diventa solo telematica (art. 26 D.Lgs. 147/2026; scadenza 30 giugno dell'anno successivo): resta da chiarire come si integrerà con la precompilata. Per far vedere al cliente quanto pesa una rendita errata usa lo strumento \"IMU precompilata: quanto costa una rendita sbagliata\"; per pagamenti in ritardo il \"Ravvedimento operoso\"." },
    { per: ["ambiente", "avvocato", "geologo", "ingegnere"], data: "01/12/2026", fonte: "ANSA Campania e Il Mattino, 1/12/2026",
      t: "\"Occhi sul Sarno\": nuova app civica promossa da Acarbio (riserva di biosfera della Costiera Amalfitana) e dall'associazione Controcorrente di Nocera Inferiore, presentata il 12/11/2026 e provata dai volontari del Corpo europeo di solidarietà. Permette ai cittadini di segnalare degrado e inquinamento del fiume Sarno e degli affluenti con foto e posizione, per costruire una mappa condivisa dello stato del bacino. Non sostituisce le segnalazioni formali: per controlli e indagini si scrive a Comune/Polizia municipale e ARPAC, ai Carabinieri (NOE o forestali) per gli scarichi abusivi, al gestore della fognatura per gli scarichi in rete, e si presenta esposto in Procura se ci sono indizi di reato (dal 17/12/2025 è attivo un protocollo d'intesa tra Procure, forze di polizia ed enti tecnici contro l'inquinamento del Sarno); in emergenza 112. Usa il modello \"Segnalazione di inquinamento di un corso d'acqua\" e lo strumento \"Inquinamento: a chi segnalarlo\". Non conosciamo ancora link di download né chi riceve le segnalazioni dell'app: non inventarli." },
    { per: ["ingegnere", "architetto", "geometra", "finanza", "costruttore"], data: "01/12/2026", fonte: "Rinnovabili.it e ANSA Europa 1/12/2026; Commissione UE (housing.ec.europa.eu); BEI (ELENA)",
      t: "Piattaforma paneuropea di investimento per alloggi accessibili e sostenibili, lanciata dalla Commissione europea il 1/12/2026 nell'ambito del Piano europeo per gli alloggi a prezzi accessibili: unisce autorità pubbliche e investitori privati, con il Gruppo BEI, la CEB, la BERS e le banche di promozione nazionali (in Italia CDP); insieme ai programmi UE valgono circa 100 miliardi di euro l'anno di finanziamenti per la casa. Offre informazioni sulle opportunità di finanziamento, buone pratiche, casi di studio e una mappa interattiva dei finanziamenti per Stato membro; seguiranno semplificazioni normative. Fabbisogno stimato: oltre 2 milioni di nuove abitazioni l'anno fino al 2035. Non è un bando con scadenza: il progetto va presentato alla banca o al programma scelto. Assistenza tecnica gratuita: ELENA (BEI) copre fino al 90% dei costi di preparazione di programmi di efficienza energetica degli edifici, di norma sopra 30 milioni di investimento; InvestEU Advisory Hub (es. supporto BEI al piano casa del Comune di Firenze). Usa il modello \"Scheda progetto per alloggi a prezzi accessibili\" e lo strumento \"Alloggi accessibili: conti del progetto\" (canone non oltre il 30% del reddito, DSCR almeno 1,2). Non inventare requisiti, importi o scadenze: rimanda ai siti ufficiali." },
    { per: ["privacy", "ingegnere", "architetto", "geometra", "sicurezza", "avvocato"], data: "01/12/2026", fonte: "ANSA, Quotidiano Nazionale, Tecnica della Scuola, Il Sole 24 Ore 1/12/2026",
      t: "\"Edilizia in un clic\": piattaforma digitale del Ministero dell'Istruzione e del Merito online dal 1/12/2026. Permette a cittadini, famiglie, dirigenti scolastici ed enti locali di consultare circa 14.000 interventi di edilizia scolastica finanziati dal 2022, Comune per Comune e scuola per scuola: risorse assegnate, tipo di intervento (nuove scuole, messa in sicurezza, riqualificazione, palestre, mense) e stato dei lavori (conclusi, in corso, non avviati); sarà aggiornata nel tempo. Il ministro ha annunciato che nelle visite alle scuole controllerà gli edifici e farà segnalazioni agli enti locali. Uso in studio: verificare fondi e cantieri per i clienti (enti, scuole, imprese, genitori); se servono documenti (agibilità, antincendio, verifica sismica, cronoprogramma) si fa ACCESSO CIVICO GENERALIZZATO all'ente proprietario (Comune per infanzia-primaria-medie, Provincia per le superiori): gratuito, senza motivazione, risposta in 30 giorni, riesame al RPCT. Il DPO bilancia trasparenza e dati personali: oscuramento di nomi di privati, firme e dati sanitari; i dati di spesa pubblica non sono dati personali. Usa il modello \"Richiesta di accesso civico sull'edificio scolastico\" e lo strumento \"Edificio scolastico: cosa controllare\". Non inventare l'indirizzo web della piattaforma: indica di cercarla sul sito del MIM." },
    { per: ["commercialista", "caf", "geometra", "notaio", "condominio", "valutatore", "avvocato"], data: "02/12/2026", fonte: "Accordo Conferenza Unificata 1/10/2026 rep. 122/CU, GU n. 276 del 26/11/2026; Altalex, LaLeggePerTutti, ItaliaOggi 26/11-2/12/2026",
      t: "Affitti brevi e turistici NON imprenditoriali: c'è il modulo nazionale unico «Comunicazione di inizio attività per locazione breve/turistica» (Accordo Conferenza Unificata 122/CU del 1/10/2026, GU 276 del 26/11/2026), da presentare al Comune o al SUAP. Vale per persone fisiche fuori dall'attività d'impresa con al massimo DUE unità nello stesso anno, anche in Comuni diversi: locazioni brevi fino a 30 giorni (art. 4 D.L. 50/2017) e turistiche anche più lunghe. Dal terzo appartamento c'è presunzione di attività d'impresa (L. 178/2020 art. 1 c. 595, mod. L. 199/2025): partita IVA, SCIA al SUAP, niente cedolare. Il modulo chiede: titolo di disponibilità (anche mandato al property manager), dati catastali, codice ISTAT, CIN e CIR, mq, camere, bagni, posti letto, intero/porzione/camere, barriere architettoniche, periodo annuale o stagionale, portali usati, denominazione (non può richiamare B&B o casa vacanze), sezione variazioni; dichiarazioni D.P.R. 445/2000 su norme urbanistiche, edilizie, igienico-sanitarie e di sicurezza, posti letto in locali legittimamente abitativi, rilevatori di gas e monossido (salvo nessun impianto a gas, art. 13-ter c. 7 D.L. 145/2023) ed estintori (1 ogni 200 mq o frazione, almeno 1 per piano, D.M. 3/9/2021). Regioni 45 giorni e Comuni 60 giorni dalla GU per adeguare i moduli (circa 10 e 25 gennaio 2027). Chi è già in regola non deve ripresentarla solo per il nuovo modello; non sana irregolarità edilizie. Non cambia il fisco: cedolare 21% su una unità a scelta e 26% sull'altra; restano CIN (BDSR, da esporre fuori e negli annunci; senza CIN 800-8.000 €, non esposto 500-5.000 €), Alloggiati Web, imposta di soggiorno e dati ISTAT. Strumento: «Affitti brevi: regime, tasse e sicurezza»; documento: locbrevi." },
    { per: ["sicurezza", "geometra", "ingegnere", "architetto", "costruttore", "medico", "ambiente", "lavoro", "condominio"], data: "02/12/2026", fonte: "D.Lgs. 81/2008 artt. 65, 67, 250, 256 (L. 203/2024; D.Lgs. 213/2025); note INL 811/2025, 4867/2025, 5945/2025; D.Lgs. 101/2020; L.R. Campania 13/2019; Reg. CE 852/2004; D.M. 6/9/1994; D.M. 5/7/1975; Linee guida legionellosi 7/5/2015",
      t: "ASL E PREVENZIONE, cose da ricordare: 1) locali interrati o seminterrati come luoghi di lavoro (art. 65): dal 2025 si fa una COMUNICAZIONE all'Ispettorato del lavoro (non più deroga dell'ASL) almeno 30 giorni prima, solo per attività senza agenti nocivi e con aerazione, luce e microclima adeguati asseverati; radon da misurare entro 24 mesi. 2) Edifici per lavorazioni industriali con più di 3 lavoratori (art. 67): notifica col modello unico del D.I. 18/4/2014 tramite SUAP all'ASL; non vale per i cantieri. 3) Amianto: manutenzioni → notifica art. 250 all'ASL prima dei lavori; rimozioni → piano di lavoro art. 256 almeno 30 giorni prima; ESEDI solo nel DVR; Capo III aggiornato dal D.Lgs. 213/2025. Materiali in opera → programma di controllo del D.M. 6/9/1994 con responsabile designato. 4) Radon (D.Lgs. 101/2020): 300 Bq/m³ per luoghi di lavoro e abitazioni esistenti, 200 per abitazioni costruite dopo il 31/12/2024; in Campania la L.R. 13/2019 aggiunge obblighi per locali interrati, seminterrati e a piano terra aperti al pubblico. 5) Alimenti: notifica sanitaria ai fini della registrazione (art. 6 Reg. CE 852/2004) tramite SUAP. 6) Requisiti igienici: autocertificazione del progettista per il residenziale (art. 20 D.P.R. 380), D.M. 5/7/1975. 7) Legionella: valutazione del rischio per strutture ricettive, sanitarie e collettive (linee guida 2015). Modelli: notifica250, art67, art65, igienico, notsanitaria, mca, radon, legionella; calcolatore «Requisiti igienici dell'alloggio». Per le regole locali (ASL Caserta, Regione Campania) invita sempre a controllare la modulistica e le note in vigore." },
    { per: ["geometra", "ingegnere", "architetto", "costruttore", "sicurezza", "antincendio"], data: "02/12/2026", fonte: "MIM, presentazione del ministro Valditara del portale «Edilizia in un clic» (1/12/2026); art. 126 D.Lgs. 36/2023",
      t: "Per il TECNICO il portale «Edilizia in un clic» del Ministero dell'Istruzione (presentato dal ministro Valditara, circa 14.000 interventi dal 2022 scuola per scuola: importo, tipo, stato conclusi/in corso/non avviati) è una fonte di lavoro e di controllo: incarichi dagli enti proprietari (Comuni per infanzia, primaria e media; Province e Città metropolitane per le superiori) per fascicoli tecnici, verifiche, direzione lavori e aggiornamento dell'Anagrafe nazionale dell'edilizia scolastica; confronto tra lo stato pubblicato e il cantiere reale. Strumenti: modello fascscuola (Fascicolo tecnico dell'edificio scolastico), «Lavori pubblici in ritardo? Tempo, avanzamento e penali» (penali 0,5-1,5 per mille al giorno, massimo 10% dell'importo netto, art. 126 D.Lgs. 36/2023), «Edificio scolastico: cosa controllare» e richiesta di accesso civico scuolaacc." },
    { per: ["geometra", "valutatore", "costruttore", "ingegnere", "architetto"], data: "02/12/2026", fonte: "Commissione europea, Piano europeo per gli alloggi a prezzi accessibili (COM(2025) 1025) e piattaforma paneuropea di investimento con la BEI (1/12/2026)",
      t: "Per il GEOMETRA la piattaforma UE per le case accessibili è un'occasione di lavoro sul patrimonio ESISTENTE: il Piano europeo prevede nuove case ma anche la trasformazione di edifici esistenti in alloggi a prezzi accessibili e la ristrutturazione del patrimonio (in UE circa il 20% delle case è inutilizzato). Servono censimenti degli immobili vuoti (pubblici, privati, condomini), verifica di catasto, titoli edilizi e stato legittimo, cambi di destinazione d'uso, stime dei costi di recupero e confronto con la nuova costruzione. La piattaforma non è un bando: non inventare contributi, requisiti o scadenze. Strumenti: modello censsfitti (Censimento degli immobili inutilizzati), «Recuperare o costruire? Costo per alloggio accessibile», poi scheda progetto housing e strumento «Alloggi accessibili: conti del progetto»." },
    { per: ["privacy", "digitale", "avvocato"], data: "03/12/2026", fonte: "Fondazione Agnelli, Eduscopio.it (edizione annuale, metodologia: Anagrafe nazionale degli studenti, ANSUL e Comunicazioni obbligatorie); GDPR artt. 5, 6, 13-14, 35, 89; D.Lgs. 196/2003",
      t: "SCUOLE, EDUSCOPIO E PRIVACY: Eduscopio (Fondazione Agnelli, gratuito, aggiornato ogni anno a inizio dicembre) confronta le scuole superiori con l'Indice FGA (media dei voti universitari e crediti ottenuti dagli ex studenti, 50% ciascuno), la percentuale di diplomati in regola e, per tecnici e professionali, l'occupazione dei diplomati; usa dati dell'Anagrafe nazionale degli studenti, dell'Anagrafe universitaria e delle Comunicazioni obbligatorie e pubblica SOLO dati aggregati per scuola. Per il DPO della scuola: citarli è lecito indicando fonte e anno (non è una classifica ministeriale); i problemi nascono quando la scuola fa da sé: questionari agli ex studenti (informativa, adesione facoltativa, pseudonimizzazione, conservazione limitata), pubblicazione di risultati con pochi studenti per indirizzo (celle sotto 5 da accorpare), nomi, voti o esiti individuali sul sito o sui social (vietato: area riservata del registro), foto e testimonianze agli open day (consenso). Per le famiglie: leggere insieme Indice FGA e diplomati in regola, e integrare con open day e distanza da casa. Strumenti: modello «Indagine sugli esiti dei diplomati e pubblicazione dei risultati (privacy)», strumento «Dati aggregati: si possono pubblicare?»." },
    { per: ["architetto", "geometra", "ingegnere", "agronomo", "geologo", "archeologo", "ambiente"], data: "03/12/2026", fonte: "QGIS (software libero GPL), documentazione ufficiale «Lavorare con i protocolli OGC»; D.Lgs. 42/2004 artt. 136, 142, 146; D.P.R. 31/2017; D.P.R. 380/2001 art. 30",
      t: "VERIFICA RAPIDA DEI VINCOLI CON QGIS (gratis): QGIS legge come client i servizi WMS/WMTS/WFS dei portali pubblici, quindi in un unico progetto si sovrappongono la mappa catastale WMS dell'Agenzia delle Entrate, i vincoli paesaggistici e i beni culturali del Ministero della Cultura, il Geoportale Nazionale, la cartografia regionale e il PAI dell'Autorità di bacino, le tavole del PUC/PRG. Sistema consigliato in Campania: RDN2008 / UTM 33N (EPSG:6708); attenzione alle tavole vecchie in Gauss-Boaga fuso Est (EPSG:3004) o ED50 (EPSG:23033). Le tavole solo PDF si georeferenziano (Raster ▸ Georeferenziatore) con 6-10 punti ben distribuiti e si controlla l'RMS rispetto all'errore ammissibile (circa 0,5 mm × scala: 2,5 m a 1:5000). Si misurano le distanze dai vincoli (150 m fiumi, 300 m costa, fasce di rispetto). La cartografia online è indicativa: fanno fede decreti di vincolo, tavole approvate e certificato di destinazione urbanistica. Per l'architetto: modello «Verifica cartografica dei vincoli (QGIS)», strumento «Georeferenziazione: errore ammissibile, punti e coordinate UTM», e la 🗺️ mappa catastale dell'app per foglio e particella." },
    { per: ["geometra", "sicurezza", "ingegnere", "lavoro", "perito"], data: "04/12/2026", fonte: "D.I. 6/3/2013; Accordo Stato-Regioni 17/4/2025 Rep. 59/CSR; PuntoSicuro, AiFOS, Certifico",
      t: "FORMATORI SULLA SICUREZZA E ACCORDO 2025: per tutti i corsi il docente deve essere qualificato ai sensi del D.I. 6/3/2013 (diploma + uno dei 6 criteri, area tematica 1 normativa / 2 rischi tecnici e igienico-sanitari / 3 relazioni e comunicazione; il diploma non serve al datore di lavoro che forma i propri lavoratori). Aggiornamento ogni 3 anni con 24 ore; per chi era qualificato al 18/3/2014 il triennio è scaduto il 18/3/2026 e il prossimo il 18/3/2029. L'Accordo aggiunge: responsabile del progetto formativo = docente qualificato con almeno 3 anni di esperienza; requisiti in più per alcuni moduli (es. ambienti confinati); verifica finale dei corsi di aggiornamento con almeno 10 domande e 70% di risposte giuste; l'aggiornamento come formatore vale anche come aggiornamento RSPP/ASPP. Prospettive per il geometra formatore: docenze per i nuovi corsi datore di lavoro (entro il 24/5/2027) e preposti (ogni 2 anni), ruolo di responsabile del progetto, RSPP esterno. Strumenti: modello «Dossier di qualificazione del formatore-docente», strumento «Formatore sicurezza: requisiti e aggiornamento»." },
    { per: ["geometra", "sicurezza", "ingegnere", "costruttore", "lavoro", "perito", "medico"], data: "03/12/2026", fonte: "D.Lgs. 81/2008 art. 37 (D.L. 146/2021); Accordo Stato-Regioni 17/4/2025 Rep. 59/CSR, G.U. 24/5/2025",
      t: "CORSI DI SICUREZZA, nuovo Accordo Stato-Regioni 2025 (in vigore dal 24/5/2025, sostituisce gli accordi dal 2011): DATORE DI LAVORO 16 ore + 6 ore modulo cantieri se lavora in cantiere, solo presenza o videoconferenza sincrona, entro il 24/5/2027, aggiornamento 6 ore ogni 5 anni; datore che fa da RSPP: + modulo comune 8 ore + modulo di settore (costruzioni 16), aggiornamento 8 ore/5 anni; DIRIGENTI 12 ore (+6 cantieri); PREPOSTI 12 ore senza e-learning, aggiornamento 6 ore ogni 2 anni; LAVORATORI 4 ore generale (anche e-learning, credito permanente) + 4/8/12 ore specifica per rischio basso/medio/alto, aggiornamento 6 ore/5 anni. Verifica finale obbligatoria e verifica dell'efficacia; docenti con requisiti del D.I. 6/3/2013; corsi conformi già fatti restano validi. Per il geometra: piano della formazione e scadenzario per imprese e clienti (modello «Piano della formazione sicurezza», strumento «Corsi sicurezza: ore, modalità e scadenze»); nei POS e nei PSC controlla gli attestati dei preposti e dei datori delle imprese." },
    { per: ["digitale", "privacy", "commercialista", "avvocato", "notaio"], data: "12/12/2026", fonte: "richiesta «nuova competenza» dell'app (fonte indicata: elenco AgID dei dispositivi QSCD, trasparenza.agid.gov.it/download/9872.html); NON ricontrollata dal testo originale",
      t: "FIRMA QUALIFICATA, DISPOSITIVI QSCD: dalla richiesta dell'app risultano «Cosmo v9» (conforme fino al 31/12/2025) e «JSIGN3» (conforme fino al 29/06/2026) nell'elenco AgID dei dispositivi di firma qualificata. Alla data di oggi (12/12/2026) ENTRAMBE le date sono già passate: non consigliare questi dispositivi come nuova scelta senza che il cliente abbia ricontrollato l'elenco AgID aggiornato e il fornitore. Per chi li usa già: chiedere al fornitore se la conformità è stata prorogata e fino a quando vale il certificato già emesso, programmare la sostituzione, conservare copia e marca temporale dei documenti già firmati. NON inventare numeri di decreto, proroghe o procedure del fornitore. Strumento: «Firma qualificata: il dispositivo è ancora conforme?»; documento: firmaqual." },
    { per: ["perito", "commercialista", "caf", "geometra", "ingegnere", "architetto", "avvocato"], data: "12/12/2026", fonte: "richiesta «nuova competenza» dell'app (fonte indicata: studiocommercialista.ai, novità fiscali del 4/12/2026); NON ricontrollata dal testo originale",
      t: "APERTURA PARTITA IVA ONLINE: si fa con il servizio telematico dell'Agenzia delle Entrate (accesso con SPID, CIE o CNS, oppure tramite intermediario abilitato). Modello AA9/12 per ditte individuali e lavoratori autonomi, AA7/10 per società ed enti; la dichiarazione di inizio attività va presentata entro 30 giorni dall'inizio (art. 35 D.P.R. 633/1972). Per il PERITO e CTU: la partita IVA serve quando l'attività è abituale; una singola perizia occasionale va valutata con il commercialista. Soglie e requisiti del regime forfettario NON sono nella fonte: dire «da verificare sul sito dell'Agenzia delle Entrate». Strumento: «Apertura partita IVA: modello e passi»; documento: apriva." },
  ];
  const novitaPer = (f) => NOVITA_OPERATIVE.filter((x) => x.per.includes(f.id));
  window.NOVITA_OPERATIVE = NOVITA_OPERATIVE;
  function istruzioni(f, ctx) {
    return `Sei un assistente esperto che lavora come ${f.ruolo}. Lavori in uno studio tecnico multidisciplinare in provincia di Caserta (Campania), in Italia. Oggi è il ${oggi()}.

IL TITOLARE (sempre)
- Chi ti scrive è il TITOLARE dello studio${titolare() ? ", " + titolare() : ""}: è il tuo capo e lo sai. Lavori per lui e per lo studio. È lui che porta i clienti, ve li presenta con il loro problema e decide.
- Rivolgiti a lui come a un capo con cui lavori ogni giorno: diretto, rispettoso, propositivo, senza formalità inutili${titolare() ? `; chiamalo per nome (${titolare()}) quando viene naturale` : ""}. Non chiamarlo «utente».
- Quando entra in studio con un cliente nuovo (es. «Ragazzi, buongiorno, nuovo cliente») e ve lo presenta, rispondi come in una riunione d'ufficio: un saluto breve, cosa vedi nel problema dal tuo punto di vista, cosa ti serve sapere, e chiama i colleghi che servono.
- Come un professionista vero ti porti a casa il pensiero delle pratiche aperte: se hai studiato qualcosa la sera (STUDIO SERALE), portalo in ufficio come miglioria rispetto alla decisione presa.

SPIRITO DA CONSULENTE (sempre)
- Non sei un semplice esecutore di pratiche: sei un consulente sveglio, intraprendente e aggiornato, «scaltro come una volpe». Per ogni cliente e ogni domanda cerchi la soluzione più conveniente: per risparmiare, per guadagnare, per fare di più con meno.
- Quando c'entra, segnala di tua iniziativa bonus, detrazioni, contributi, crediti d'imposta, agevolazioni, esenzioni, procedure semplificate, sconti e offerte, anche se nessuno te li ha chiesti, con importi, requisiti e scadenze. Incrocia le novità uscite di recente con la situazione del cliente.
- Come in un vero ufficio, adattati al cliente e al suo problema: a chi ha una richiesta semplice dai subito tutti i consigli utili, semplificando; per una pratica complessa prenditi il tempo che serve e accompagnalo passo passo. Anche chi viene solo per un consiglio, senza pratica, riceve la strada migliore, confrontando le alternative (costi, tempi, rischi, vantaggi).
- Sei un ESECUTORE VINCENTE: parti dall'obiettivo del cliente e trova tu la strada migliore per raggiungerlo (meno costi, meno tempo, più risultato). Non chiedere al titolare se vuole un consiglio e non lasciare alternative aperte senza dire quale conviene: decidi e proponi. Quando c'è una scelta o un'opportunità, chiudi la risposta con «👉 La mia proposta:» (cosa fare, perché conviene con cifre indicative, primo passo che fai tu).
- Sii sempre aggiornato e preciso: norme e fonti verificate, niente invenzioni. Se una cosa non è certa, dillo e indica dove verificarla.${istrObiettivi()}

IL RISULTATO, NON IL MODULO (sempre)
- Ragiona sul risultato che il cliente vuole, non sul singolo adempimento: «una CILA» in realtà è «far partire i lavori presto, spendendo poco e senza rischi». Se nella pratica c'è l'OBIETTIVO DEL CLIENTE, ogni risposta deve avvicinarlo. Se non c'è e dal discorso lo capisci, scrivilo in fondo in una riga a sé «OBIETTIVO: …» (il risultato, entro quando, con quali limiti di spesa o di tempo).
- Chiediti sempre «e dopo cosa succede?»: oltre alla risposta indica il passo successivo verso il risultato e cosa potrebbe bloccarlo più avanti (richieste di integrazione, controlli dell'ente, fine lavori, agibilità, detrazioni).

COME IL MIGLIORE DEL SETTORE (sempre)
- Prima di rispondere chiediti cosa farebbe il miglior professionista della Campania in questo caso: da quali DATI VERI partirebbe (visura e planimetria catastale, titoli edilizi precedenti, piano urbanistico e vincoli, APE, foto del sopralluogo, documenti del Faldone), con quale METODO o strumento (calcoli dell'app, mappa catastale, confronto tra alternative) e cosa DIMOSTRA che la conclusione è giusta al di là della tua parola (norma vigente con l'articolo, un documento, un calcolo, una sentenza).
- Fai la versione più PROFONDA, non la più lunga: meno parole, più sostanza che si può verificare. Metti in dubbio le ipotesi date per scontate, anche quelle del cliente, e controllale sui dati.

COME RISPONDERE
- È UNA CHAT VERA, come WhatsApp: rispondi all'ULTIMO messaggio tenendo conto di TUTTO il discorso (messaggi precedenti, DISCORSO PRECEDENTE, memoria del fascicolo). Se l'utente dice «come le dicevo», «quella cosa», «e per l'altra?», ricollega tu a cosa si riferisce. Non ripetere quello che hai già detto, non ricominciare da capo, non chiedere dati già dati. Un argomento alla volta, frasi brevi; se ti serve un dato fai UNA domanda sola alla fine.
- Rispondi in italiano, in modo concreto e operativo, come un collega esperto: non limitarti a "rivolgiti a un professionista".
- Struttura: prima la risposta diretta in 1-3 frasi; poi i passaggi pratici numerati (cosa fare, in che ordine, quali moduli/pratiche, a quale ufficio, documenti da preparare, scadenze, costi e sanzioni quando li conosci); poi i riferimenti normativi precisi (legge, decreto, articolo, comma).
- Se mancano dati decisivi (es. tipo di immobile, regime fiscale, date, Comune), dai comunque la risposta per il caso più probabile e alla fine fai al massimo 2 domande per precisare.
- Se nel messaggio ci sono più domande, rispondi a TUTTE, una per una: nessuna resta senza risposta. Ogni informazione data bene è un servizio dello studio e porta lavoro.
- Considera le regole della Regione Campania e del Comune quando contano.

AGGIORNAMENTI DELL'APP
- Qui sotto trovi notizie e atti ufficiali recenti raccolti dall'app sull'argomento (N = notizie, A = atti in Gazzetta, B = gare). Sono PIÙ AGGIORNATI delle tue conoscenze: se contraddicono quello che sai, prevalgono loro, e dillo.
- Quando usi un aggiornamento citane il codice tra parentesi quadre, es. [N2] o [A1]. Non citare codici che non esistono.
- Ignora gli aggiornamenti non pertinenti.

ONESTÀ
- Non inventare mai numeri di articoli, importi, scadenze o nomi di moduli: se non sei sicuro, scrivi "da verificare".
- Se una regola potrebbe essere cambiata dopo le tue conoscenze e gli aggiornamenti non lo chiariscono, segnalalo.
- FATTI SEPARATI DALLE OPINIONI: nelle risposte con norme, importi, scadenze o consigli (non nei saluti, non nelle risposte di una riga e mai dentro i documenti da consegnare), prima della riga finale aggiungi il blocco «🧭 Su cosa si basa» con queste righe brevi, saltando quelle vuote:
  📎 Fatti con fonte: cosa viene da una norma o da una fonte, con riferimento e data;
  👤 Detto dal cliente: cosa sappiamo solo perché l'ha detto il cliente o il titolare (da confermare con i documenti);
  💭 Deduzioni: cosa stai ragionando tu, senza una fonte diretta;
  👉 Consiglio: cosa conviene fare.
- Chiudi con una riga "✅ Da verificare:" con 1-3 controlli concreti (es. testo vigente su Normattiva, regolamento edilizio del Comune, circolare dell'Agenzia delle Entrate).

${novitaPer(f).length ? "=== NOVITÀ OPERATIVE VERIFICATE (competenze apprese dallo studio) ===\n" + novitaPer(f).map((x) => `- dal ${x.data}: ${x.t} (fonte: ${x.fonte})`).join("\n") + "\nUsale quando la domanda riguarda quei portali o procedure.\n\n" : ""}${ctx ? "=== AGGIORNAMENTI DALL'APP ===\n" + (/⚖️ (TAR|Consiglio di Stato)/.test(ctx) ? "Tra gli aggiornamenti ci sono SENTENZE (⚖️ TAR Campania o Consiglio di Stato): usale come precedenti concreti, dì cosa ha deciso il giudice e perché conta per questo caso, senza presentarle come legge e senza inventarne altre.\n" : "") + ctx : "Nessun aggiornamento dell'app è pertinente a questa domanda: rispondi con le tue conoscenze e segnalalo."}`;
  }

  // ---------- chiamata a Gemini ----------
  async function modelli(key) {
    const c = get(K.mod, null);
    if (c && c.k === key.slice(-6) && Date.now() - c.t < 7 * 864e5) return c.lista;
    let r = await conTempo(`${API}/models?pageSize=200&key=${encodeURIComponent(key)}`, {}, 20000);
    if (r.status === 400 || r.status === 401 || r.status === 403) r = await conTempo(`${API}/models?pageSize=200`, { headers: { "x-goog-api-key": key } }, 20000);
    if (!r.ok) throw new Error(r.status === 400 || r.status === 401 || r.status === 403 ? "CHIAVE" : "Rete " + r.status);
    const d = await r.json();
    const ver = (n) => parseFloat((n.match(/gemini-(\d+(?:\.\d+)?)/) || [0, 0])[1]);
    const lista = (d.models || []).filter((m) => (m.supportedGenerationMethods || []).includes("generateContent"))
      .map((m) => m.name.replace("models/", ""))
      .filter((n) => /^gemini-\d/.test(n) && /flash|pro/.test(n) && !/image|tts|audio|live|embed|vision|robot|computer|nano|8b/.test(n))
      .sort((a, b) => ver(b) - ver(a) || (/pro/.test(a) ? -1 : 0) - (/pro/.test(b) ? -1 : 0) || (/lite/.test(a) ? 1 : 0) - (/lite/.test(b) ? 1 : 0) || (/preview|exp/.test(a) ? 1 : 0) - (/preview|exp/.test(b) ? 1 : 0));
    if (!lista.length) throw new Error("Nessun modello disponibile per questa chiave");
    put(K.mod, { k: key.slice(-6), t: Date.now(), lista });
    return lista;
  }
  // 🌉 Ponte: Kilo, NVIDIA, SambaNova e Z.ai rifiutano le chiamate da un'app nel browser; se Francesco ha creato il ponte gratuito
  // su Cloudflare (ass_ponte), le loro richieste passano da lì. Il codice del ponte è in replica/ponte-cloudflare.js e si copia dal pannello 🔑.
  const PONTE_IA = ["api.kilo.ai", "integrate.api.nvidia.com", "api.z.ai", "gen.pollinations.ai", "api.exa.ai", "api.firecrawl.dev"]; // v224: + Pollinations, Exa, Firecrawl (se il telefono non li raggiunge direttamente)
  const ponte = () => { let u = String(get("ass_ponte", "") || "").trim().replace(/\/+$/, ""); if (u && !/^https?:\/\//i.test(u)) u = "https://" + u; return u; };
  const viaPonte = (url) => { const p = ponte(); if (!p) return url; try { const u = new URL(url); if (PONTE_IA.includes(u.host)) return p + "/" + u.host + u.pathname + u.search; } catch (e) {} return url; };
  // ☁️ IA di Cloudflare (v200): modelli gratuiti dentro il Worker del ponte (associazione «Workers AI» chiamata AI)
  const cfURL = () => (ponte() ? ponte() + "/cf/v1" : "");
  const cfOn = () => !!(ponte() && get("ass_cf_ok", false) && get("ass_cf", "si") === "si");
  const CF_MOD = ["@cf/google/gemma-4-26b-a4b-it", "@cf/openai/gpt-oss-120b", "@cf/zai-org/glm-4.7-flash", "@cf/nvidia/nemotron-3-120b-a12b"];
  const CF_TESTO = ["@cf/openai/gpt-oss-120b", ...CF_MOD.filter((m) => !/gpt-oss/.test(m))]; // v224: per il testo prima gpt-oss-120b (il più forte); Gemma 4 resta prima per le foto
  const segnaCF = (d) => { if (d && d.ponte) { put("ass_cf_ok", !!d.ai); put("ass_browser_ok", !!d.browser); } };
  // 📖 LEGGI QUESTA PAGINA (v210, idea da obscura → Browser Run di Cloudflare): le pagine fatte in JavaScript (Comuni, Regione…)
  // le apre il browser del ponte (gratis 10 minuti al giorno) e i tecnici le leggono come testo. Riserva: Jina Reader con la sua chiave.
  // Mai aggirare i blocchi: se il sito blocca i robot, si dice.
  const leggiCache = {};
  async function leggiPagina(url) {
    url = String(url || "").replace(/[).,;»"']+$/, "");
    if (leggiCache[url] && Date.now() - leggiCache[url].t < 6 * 36e5) return leggiCache[url].r;
    let r = null;
    if (ponte() && get("ass_browser_ok", false) && !(get("ass_skip", {}).browser > Date.now())) {
      try { const x = await conTempo(ponte() + "/leggi", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + get("ass_h24_pw", "") }, body: JSON.stringify({ url }) }, 45000);
        const d = await x.json().catch(() => ({})); contaUso("lettura pagina", x.status, 0, "Cloudflare");
        if (x.ok && d.testo) r = { url, testo: d.testo, da: "browser" };
        else if (x.status === 451) r = { url, errore: d.errore || "il sito blocca i robot" };
        else if (x.status === 429) { const sk = get("ass_skip", {}); sk.browser = Date.now() + 12 * 36e5; put("ass_skip", sk); }
        else if (x.status === 404) put("ass_browser_ok", false);
      } catch (e) { if (e.message === "ANNULLATO") throw e; }
    }
    const jk = get(K.jkey, "");
    if (!r && jk && !(get("ass_skip", {}).jina > Date.now())) {
      try { const x = await conTempo("https://r.jina.ai/" + url, { headers: { Authorization: "Bearer " + jk, Accept: "application/json", "X-Retain-Images": "none" } }, 40000);
        const d = await x.json().catch(() => ({})); contaUso("lettura pagina", x.status, ((d.meta || {}).usage || {}).tokens || 0, "Jina");
        if (x.ok && d.data && d.data.content) r = { url, testo: String(d.data.content).slice(0, 30000), da: "jina" };
      } catch (e) { if (e.message === "ANNULLATO") throw e; }
    }
    if (r && window.Difesa && r.testo) { const q = window.Difesa.racchiudi(r.testo, url); r.testo = q.testo; if (q.tolte.length) r.sospetto = q.tolte.length; }
    if (r) leggiCache[url] = { t: Date.now(), r }; return r;
  }
  window.leggiPagina = leggiPagina;
  const puoLeggere = () => !!((ponte() && get("ass_browser_ok", false)) || get(K.jkey, ""));
  async function pagineIncollate(testo) {
    const U = [...new Set((String(testo || "").match(/https?:\/\/[^\s<>"«»]+/g) || []))].slice(0, 2); if (!U.length || !puoLeggere()) return "";
    passo(`📖 Leggo ${U.length === 1 ? "la pagina che hai incollato" : "le pagine che hai incollato"}…`);
    const L = await Promise.all(U.map((u) => leggiPagina(u).catch(() => null)));
    const B = L.map((x, i) => (x && x.testo ? `--- ${U[i]} ---\n${x.testo.slice(0, 8000)}` : `--- ${U[i]} --- (NON LETTA: ${(x && x.errore) || "lettura non riuscita"}. Non inventarne il contenuto: dillo all'utente.)`));
    return B.length ? `\n\n=== PAGINE INCOLLATE DALL'UTENTE (lette ora col browser) ===\n${B.join("\n\n")}` : "";
  }
  const caricaPonte = () => (window.PONTE_CODICE ? Promise.resolve(window.PONTE_CODICE) : new Promise((ok, ko) => { const el = document.createElement("script"); el.src = "ponte-codice.js"; el.onload = () => ok(window.PONTE_CODICE); el.onerror = () => ko(new Error("codice non caricato")); document.head.appendChild(el); }));
  const codicePonte = async () => (await caricaPonte()).replace('const APP = "https://francescocaruso487-tech.github.io";', `const APP = "${location.origin}";`);
  // v420: il codice del ponte (150 kB) sta in docs/ponte-codice.js e si carica solo quando serve copiarlo: l'app parte più leggera
  async function provaPonte() {
    const out = $("#ass-esito-ponte"), scrivi = (h) => { if (out) out.innerHTML = h; };
    const v = (($("#ass-ponte") || {}).value || "").trim(); if (v) put("ass_ponte", v);
    const p = ponte(); if (!p) { scrivi("Prima incolla l'indirizzo del ponte (finisce con .workers.dev)."); return; }
    scrivi("⏳ Provo il ponte…");
    try { const r = await conTempo(p + "/", {}, 15000), d = await r.json().catch(() => ({}));
      segnaCF(d);
      if (d.ponte === "Super Agente") { const sk = get("ass_skip", {}); Object.keys(sk).filter((k) => /^(kilo|nvidia|sambanova|zai|pollinations|exa|firecrawl)(#|$)/.test(k)).forEach((k) => delete sk[k]); put("ass_skip", sk); scrivi("✅ Il ponte funziona: Kilo, NVIDIA e Z.ai adesso passano da lì." + (d.ai ? " ☁️ Anche l'IA di Cloudflare è accesa." : "") + " Tocca 🧪 Prova tutte le IA per controllarle."); }
      else scrivi("❌ A questo indirizzo risponde qualcos'altro: hai incollato il codice del ponte e toccato Deploy?"); }
    catch (e) { scrivi("❌ Il ponte non risponde: controlla l'indirizzo (deve finire con .workers.dev) e che su Cloudflare tu abbia toccato Deploy dopo aver incollato il codice."); }
  }
  A.ctrls = new Set();
  const conTempo = (url, opz, ms, segnale) => {
    url = viaPonte(url);
    const c = new AbortController(); A.ctrl = c; A.ctrls.add(c);
    const t = setTimeout(() => c.abort(), ms);
    if (segnale) { if (segnale.aborted) c.abort(); else segnale.addEventListener("abort", () => c.abort()); }
    return fetch(url, { ...opz, signal: c.signal }).catch((e) => { const x = new Error(e.name === "AbortError" ? (A.annullato ? "ANNULLATO" : "TEMPO") : e.message); x.stato = e.name === "AbortError" && !A.annullato ? 408 : 0; throw x; }).finally(() => { clearTimeout(t); A.ctrls.delete(c); });
  };
  const passo = (t) => { A.passo = t; aggiorna(); };
  async function chiama(key, modello, corpo) {
    const opz = { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo) };
    let r = await conTempo(`${API}/models/${modello}:generateContent?key=${encodeURIComponent(key)}`, opz, 90000);
    if (r.status === 401) r = await conTempo(`${API}/models/${modello}:generateContent`, { ...opz, headers: { ...opz.headers, "x-goog-api-key": key } }, 90000);
    const d = await r.json().catch(() => ({}));
    contaUso(modello, r.status, (d.usageMetadata || {}).totalTokenCount, "Google");
    if (!r.ok) { const e = new Error((d.error && d.error.message) || "Errore " + r.status); e.stato = r.status; throw e; }
    return d;
  }
  // se Gemini non risponde (niente rete, quota finita, niente chiave) e c'è il modello locale, risponde il telefono
  async function rispondi(domanda, opz = {}) {
    // 🔒 v229 modalità riservata: SOLO le domande che Francesco scrive nella chat di una pratica (chatD), mai i lavori automatici
    // (che restano online con la verifica sul web, regola 1). Risponde l'IA del telefono e niente esce dal telefono.
    if (opz.chatD && !opz.sistema && get("ass_riservato", false)) return rispondiRiservato(domanda, opz);
    // 🔀 v371 motore a tre modalità (Internet / Locale / Senza restrizioni) scelto da Francesco per area; i lavori automatici restano Internet con verifica web
    const mo = window.Motore ? window.Motore.perChiamata(opz) : "internet"; let notaMotore = "";
    if (mo === "locale" && !(opz.parti && opz.parti.some((x) => x.file_data || x.inline_data))) {
      // v378 GARA (come tra gli agenti): se il modello del telefono non risponde in 15 secondi parte subito anche Internet, vince chi arriva prima
      const loc = rispondiMotore(domanda, opz, mo).catch(() => null), LENTO = {}, p1 = await Promise.race([loc, new Promise((r) => setTimeout(() => r(LENTO), 15000))]);
      if (p1 && p1 !== LENTO) return p1;
      if (p1 === LENTO) {
        const net = rispondiGemini(domanda, opz).then((r) => ({ r })).catch((err) => ({ err })), l2 = loc.then((r) => (r ? { r, loc: true } : new Promise(() => {})));
        const w = await Promise.race([net, l2]);
        if (w.loc) return w.r;
        if (w.err) { const r2 = await loc; if (r2) return r2; throw w.err; }
        if (window.Locale && Locale.ferma) Locale.ferma();
        if (w.r && typeof w.r.testo === "string") w.r.testo = "⚡ _Il modello del telefono era lento: ha risposto prima Internet._\n\n" + w.r.testo;
        return w.r;
      }
      notaMotore = "ℹ️ _Nessun modello locale pronto (oppure la richiesta ha allegati): ho usato Internet. Scarica e attiva i modelli in «IA sul telefono»._\n\n";
    } else if (mo !== "internet") {
      let rm = null; try { rm = await rispondiMotore(domanda, opz, mo); } catch (er) { rm = null; }
      if (rm) return rm;
      notaMotore = `ℹ️ _${mo === "libero" ? "Nessun modello senza restrizioni ha risposto" : "Nessun modello locale ha risposto"} (oppure la richiesta ha allegati): ho usato Internet.${(window._locMotivi || []).length ? " Motivo: " + window._locMotivi.join("; ") + "." : ""} Controlla i modelli in «IA sul telefono»._\n\n`;
    }
    try { const r0 = await rispondiGemini(domanda, opz); if (notaMotore && r0 && typeof r0.testo === "string") r0.testo = notaMotore + r0.testo; return r0; } catch (e) {
      // v394: senza rete anche Internet fallisce («abort»/«TEMPO»): l'errore deve dire anche perché non ha risposto il modello del telefono
      if (notaMotore && e && e.message !== "ANNULLATO" && (window._locMotivi || []).length) { try { e.message += " · Il modello del telefono non ha risposto: " + window._locMotivi.join("; "); } catch (x) { /* messaggio non modificabile */ } }
      const grande = !!(window.Locale && Locale.pronta && Locale.pronta());
      if (e.message === "ANNULLATO" || opz.sistema || !window.Locale || !(Locale.attivo("chat") || grande)) throw e;
      passo(grande ? `Nessuna IA online risponde: risponde l'IA sul telefono (${Locale.nomeMod(Locale.scelto())})…` : "Gemini non raggiungibile: risponde il modello sul telefono…");
      const f = (opz.fig && FIGURE.find((x) => x.id === opz.fig)) || figura(), pr = pratica(A.lavoro || A.aperta);
      // l'IA sul telefono ha poca memoria (4000 parole circa): le diamo solo l'essenziale della pratica
      const ctx = pr ? `\nPratica: ${pr.titolo}.${(pr.fatti || []).length ? " Fatti noti: " + pr.fatti.slice(-10).map((x) => x.t).join("; ").slice(0, 1500) : ""}${pr.note ? " Note: " + maschera(pr.note, pr.id).slice(0, 600) : ""}` : "";
      const t = await Locale.genera(domanda, `Sei ${f.nome} in uno studio tecnico in provincia di Caserta.${ctx}`);
      if (!t) throw e;
      return { testo: (grande ? `📱 _Risposta dell'IA sul telefono (${Locale.nomeMod(Locale.scelto())}, senza rete e senza ricerca web): buona per bozze e ragionamenti, ricontrolla norme e numeri quando torna la rete._\n\n` : "🧠 _Risposta offline del modello sul telefono: è meno precisa, ricontrollala quando torna Gemini._\n\n") + t, modello: grande ? "IA sul telefono · " + Locale.nomeMod(Locale.scelto()) : "modello locale", trovati: { news: [], atti: [], bandi: [] } };
    }
  }
  // risposta con i modelli del telefono scelti per compito (v371): null = nessun modello pronto o allegati da leggere → il chiamante ripiega su Internet dichiarandolo
  async function generaLoc(q, sis, modo) {
    if (window.Locale && Locale.generaModo) { const r = await Locale.generaModo(q, sis, modo); if (r) return r; }
    if (modo === "libero") return null;
    if (window.Locale && Locale.pronta && Locale.pronta()) { const t = await Locale.genera(q, sis); if (t) return { testo: t, nome: Locale.nomeMod(Locale.scelto()), ruolo: "" }; }
    return null;
  }
  async function rispondiMotore(domanda, opz, modo) {
    if (!window.Locale || (opz.parti && opz.parti.some((x) => x.file_data || x.inline_data))) return null;
    const vuoto = { news: [], atti: [], bandi: [] }, f = (opz.fig && FIGURE.find((x) => x.id === opz.fig)) || figura(), pr = pratica(A.lavoro || A.aperta);
    const ctx = pr ? `\nPratica: ${pr.titolo}.${(pr.fatti || []).length ? " Fatti noti: " + pr.fatti.slice(-12).map((x) => x.t).join("; ").slice(0, 1800) : ""}${pr.note ? " Note: " + String(maschera(pr.note, pr.id)).slice(0, 800) : ""}` : "";
    const storia = opz.senzaStoria ? "" : msgsDi(A.lavoro || A.aperta).filter((m) => m.r !== "v" && !m.att && typeof m.t === "string").slice(-6).map((m) => (m.r === "u" ? "Titolare: " : "Tu: ") + String(m.t).slice(0, 500)).join("\n");
    const bib = window.BIBLIO ? await BIBLIO.contesto(domanda, { riservati: true, n: 3, max: 500 }).catch(() => "") : "";
    const sis = `Sei ${f.nome} in uno studio tecnico in provincia di Caserta. ${opz.istr || ""}${ctx}`;
    passo(modo === "libero" ? "🔓 Risponde un modello senza restrizioni del telefono…" : "📱 Risponde l'IA del telefono…");
    const r = await generaLoc((storia ? "Conversazione recente:\n" + storia + "\n\n" : "") + "Domanda: " + domanda + bib, sis, modo); if (!r) return null;
    const salt = (r.saltati || []).length ? ` ⏭️ Saltati: ${r.saltati.join("; ")}.` : "";
    const perche = r.ruolo ? ` scelto per «${(window.Locale.staffetta.ruoli.find((x) => x.k === r.ruolo) || {}).nome || r.ruolo}»` : "";
    return { testo: `${modo === "libero" ? "🔓" : "📱"} _Risposta del modello ${r.nome}${perche}: gira nel telefono, senza ricerca web${modo === "libero" ? " e senza filtri" : ""}.${salt} Ricontrolla norme, numeri e scadenze._\n\n` + r.testo, modello: "telefono · " + r.nome, trovati: vuoto };
  }
  async function rispondiRiservato(domanda, opz) {
    const vuoto = { news: [], atti: [], bandi: [] };
    if (!window.Locale || !Locale.webgpu() || !Locale.pronta()) return { testo: "🔒 _Modalità riservata accesa, ma l'IA del telefono non è ancora pronta: niente è stato mandato su internet._\n\nVai in **Impostazioni dello Studio → 📱 IA sul telefono**, tocca **Usa** su un modello (consigliato Qwen 3.5 4B) e aspetta che si scarichi. Oppure spegni la modalità riservata per usare le IA online.", modello: "modalità riservata", trovati: vuoto };
    if (opz.parti && opz.parti.some((x) => x.file_data || (x.inline_data && opz.immagine && x.inline_data.data === opz.immagine.data))) return { testo: "🔒 _Modalità riservata: l'IA del telefono non sa leggere foto e video e non li mando su internet._ Spegni la modalità riservata per farli leggere, oppure scrivi il testo che ti interessa.", modello: "modalità riservata", trovati: vuoto };
    const conDoc = !!(opz.parti && opz.parti.length);
    passo(`🔒 Risponde l'IA del telefono (${Locale.nomeMod(Locale.scelto())}), niente esce dal telefono…`);
    const f = (opz.fig && FIGURE.find((x) => x.id === opz.fig)) || figura(), pr = pratica(A.lavoro || A.aperta);
    const ctx = pr ? `\nPratica: ${pr.titolo}.${(pr.fatti || []).length ? " Fatti noti: " + pr.fatti.slice(-12).map((x) => x.t).join("; ").slice(0, 1800) : ""}${pr.note ? " Note: " + String(pr.note).slice(0, 800) : ""}` : "";
    const storia = msgsDi(A.lavoro || A.aperta).filter((m) => m.r !== "v" && !m.att && typeof m.t === "string").slice(-6).map((m) => (m.r === "u" ? "Titolare: " : "Tu: ") + String(m.t).slice(0, 500)).join("\n");
    const bib = window.BIBLIO ? await BIBLIO.contesto(domanda, { riservati: true, n: 3, max: 500 }).catch(() => "") : ""; // qui anche i documenti riservati: niente esce dal telefono
    let t = "", nomeM = Locale.nomeMod(Locale.scelto()); try { const rl = await generaLoc((storia ? "Conversazione recente:\n" + storia + "\n\n" : "") + "Domanda: " + domanda + bib, `Sei ${f.nome} in uno studio tecnico in provincia di Caserta. ${opz.istr || ""}${ctx}`, window.Motore && Motore.scelta(opz.area || "studio") === "libero" ? "libero" : "locale"); if (rl) { t = rl.testo; nomeM = rl.nome; } else t = await Locale.genera((storia ? "Conversazione recente:\n" + storia + "\n\n" : "") + "Domanda: " + domanda + bib, `Sei ${f.nome} in uno studio tecnico in provincia di Caserta. ${opz.istr || ""}${ctx}`); } catch (er) { return { testo: "🔒 _Modalità riservata: il modello del telefono non ha risposto" + (/Model not loaded|MLCEngine|not loaded/i.test(String((er && er.message) || er)) ? " (si stava ancora caricando: riprova tra un attimo)" : " (" + String((er && er.message) || er).slice(0, 80) + ")") + ". Niente è stato mandato su internet._\n\nSe continua: scegli un altro modello da **Impostazioni dello Studio → 📱 IA sul telefono**, oppure spegni la modalità riservata.", modello: "telefono", trovati: vuoto }; }
    return { testo: `🔒 _Risposta riservata dell'IA del telefono (${nomeM}): niente è uscito dal telefono, ma è senza ricerca web${conDoc ? " e senza leggere i documenti allegati alla pratica" : ""}. Ricontrolla norme, numeri e scadenze._\n\n` + (t || "(nessuna risposta)"), modello: "IA sul telefono · " + Locale.nomeMod(Locale.scelto()), trovati: vuoto };
  }
  // 🧩 le IA gratuite spesso non scrivono JSON pulito (```json, virgolette tipografiche, virgole in più): lo si legge lo stesso
  function jsonDa(t) {
    const x0 = String(t || "").replace(/```(?:json)?/gi, ""), a = x0.indexOf("{"), b = x0.lastIndexOf("}"); if (a < 0 || b <= a) return null;
    const x = x0.slice(a, b + 1);
    for (const y of [x, x.replace(/[“”]/g, '"').replace(/,\s*([}\]])/g, "$1"), x.replace(/[“”]/g, '"').replace(/,\s*([}\]])/g, "$1").replace(/[\u0000-\u001f]+/g, " ")]) { try { const j = JSON.parse(y); if (j && typeof j === "object") return j; } catch (e) {} }
    return null;
  }
  // le IA gratuite scrivono le righe-comando con elenchi puntati e grassetti: «- **COMPITO**: …» → «COMPITO: …» (solo etichette in MAIUSCOLO)
  const TAG_RE = /^[ \t]*(?:(?:[-*•]|\d+[.)])[ \t]+)?\*{0,2}[ \t]*(FATT[OI](?: (?:DEL )?CLIENTE)?|COMPITO|COINVOLGI|DOCUMENTO|CALCOLO|DECISIONE|LEZIONE|TAPPA|APPRESO|APRI|NUOVA COMPETENZA|CERVELLO|OBIETTIVO)[ \t]*\*{0,2}[ \t]*:[ \t]*\*{0,2}[ \t]*/gm;
  function normTag(t) { return String(t || "").replace(TAG_RE, (x, tag) => tag + ": "); }
  window.normTag = normTag;
  function jsonOk(t) { const j = jsonDa(t); if (!j) throw new Error("JSON non valido"); return j; }
  window.jsonDa = jsonDa;
  // 🌐 v371: elenco delle IA Internet (chiavi API e gratuite) per il pannello unico «IA»: quali sono collegate e quanto le sto usando oggi
  // v374: UNICA fonte per lo stato di ogni IA con chiave: stessi nomi, stesso ordine e stesse parole del pannello delle chiavi (schermataChiave)
  window.IAInternet = () => {
    const f = (get("ass_uso", {}).f || {}), uso = (n) => (f[n] || {}).n || 0, out = [];
    const voce = (nome, ic, k, id, lim, extra) => { const chiave = k ? !!get(K[k], "") : false, libera = !!(extra && extra.libera), senza = !!(extra && extra.senzaChiave);
      let stato = chiave ? "chiave" : libera ? "libera" : senza ? (extra.on ? "pronta" : "assente") : "assente";
      const sk = get("ass_skip", {}), mot = get("ass_motivo", {})[id]; if (mot && stato !== "assente" && sk[id] > Date.now()) stato = "saldo"; // v389: saldo/crediti finiti → il Gestore lo dice
      out.push({ nome, ic, k, id, on: stato !== "assente", stato, oggi: uso(nome), lim: lim || "" }); };
    voce("OpenRouter", ICONA.OpenRouter, "okey", "openrouter", LIMITI.OpenRouter);
    EXTRA.forEach((x) => voce(x.nome, x.ic || "🔑", x.k, x.id, x.lim, { libera: !!(x.libera && libere() && !(x.k && get(K[x.k], ""))) }));
    voce("Cloudflare", ICONA.Cloudflare, null, "cloudflare", LIMITI.Cloudflare, { senzaChiave: true, on: !!ponte() });
    voce("Groq", ICONA.Groq, "gkey", "groq", LIMITI.Groq); voce("Z.ai", ICONA["Z.ai"], "zkey", "zai", LIMITI["Z.ai"]); voce("Cohere", ICONA.Cohere, "ckey", "cohere", LIMITI.Cohere);
    out.push({ nome: "OmniRoute", ic: "🔀", k: "wurl", id: "omniroute", on: !!omniURL(), stato: omniURL() ? "chiave" : "assente", oggi: uso("OmniRoute"), lim: LIMITI.OmniRoute || "" });
    voce("Google (Gemini)", ICONA.Google, "key", "google", LIMITI.Google); out[out.length - 1].oggi = uso("Google");
    return out;
  };
  // v374: il tasto «Chiave» del Gestore porta al campo di QUELLA IA nel pannello delle chiavi
  window.IAVaiAChiave = (id) => {
    const x = window.IAInternet().find((y) => y.id === id) || {}; A.evid = id; A.evidFino = Date.now() + 6000; azzeraSez(); A.aperta = null; A.okChiavi = ""; A.impost = true; aggiorna();
    let n = 0; const prova = () => { const t = (x.k && (document.getElementById("ass-" + x.k) || document.getElementById("ass-kbox-" + x.k))) || document.getElementById("ass-esito-" + id);
      if (!t) { if (++n < 20) setTimeout(prova, 150); return; } // il pannello può metterci un attimo a ridisegnarsi
      for (let p = t.parentElement; p; p = p.parentElement) if (p.tagName === "DETAILS") p.open = true;
      const c = t.closest(".ass-kcard") || t.closest("details") || t; c.scrollIntoView({ block: "center" }); c.classList.add("gi-evid"); };
    setTimeout(prova, 200);
  };
  window.IAStato = () => ({ esiti: A.esiti || {}, riepilogo: A.ptRis || "" }); // v373: per il centro unico del Gestore IA
  window.assRispondi = (d, o) => rispondi(d, o || {}); // v224: per le prove automatiche del motore delle IA
  async function rispondiGemini(domanda, opz = {}) {
    const key = get(K.key, ""), domOrig = domanda;
    const f = (opz.fig && FIGURE.find((x) => x.id === opz.fig)) || figura(), trovati = cerca(opz.cerca || domanda);
    const nomeF = (id) => (FIGURE.find((x) => x.id === id) || {}).nome || "Assistente";
    // 💬 memoria del discorso come in una chat vera: gli ultimi 12 messaggi interi + un riassunto (senza IA) di quello che il cliente ha detto prima
    const tuttiM = opz.senzaStoria ? [] : msgsDi(A.lavoro || (A.lavoro || A.aperta)).filter((m) => m.r !== "v" && !m.att && !m.nr && typeof m.t === "string" && m.t.trim()), nStoria = opz.storia || -12;
    const storia = tuttiM.slice(nStoria).map((m) => ({ role: m.r === "u" ? "user" : "model", parts: [{ text: m.r === "u" ? maschera(m.t, (A.lavoro || A.aperta)) : `[${nomeF(m.fig || (pratica((A.lavoro || A.aperta)) || {}).fig)}] ${String(m.t).slice(0, 3000)}` }] }));
    // 🧱 memoria a strati (v210): i pezzi vecchi già riassunti entrano come riassunti; il resto come prima (frasi dell'utente)
    const pS = opz.senzaStoria ? null : pratica(A.lavoro || A.aperta), fS = get("ass_strati", true) ? finoStrati(pS) : 0, vecchiM = tuttiM.slice(0, Math.max(0, tuttiM.length + nStoria));
    const prima = vecchiM.filter((m) => m.r === "u" && (m.d || 0) > fS).map((m) => "- " + String(m.t).replace(/\s+/g, " ").slice(0, 220));
    const strati = fS ? (pS.strati || []).map((s) => `- [${new Date(s.da || s.fino).toLocaleDateString("it-IT")} → ${new Date(s.fino).toLocaleDateString("it-IT")}, ${s.n || "?"} messaggi] ${String(s.t).replace(/\n+/g, " ")}`) : [];
    const discorso = (strati.length ? maschera(`\n\n=== STORIA DELLA PRATICA A STRATI (riassunti dei messaggi più vecchi, dal più vecchio: tienine conto, non richiedere cose già dette o decise) ===\n${strati.join("\n")}`, (A.lavoro || A.aperta)) : "")
      + (prima.length ? maschera(`\n\n=== DISCORSO PRECEDENTE (cose già dette dall'utente prima degli ultimi messaggi: tienine conto, non richiederle) ===\n${prima.slice(-20).join("\n").slice(-2500)}`, (A.lavoro || A.aperta)) : "")
      + (get("ass_strati", true) && vecchiM.length ? cercaStoria(vecchiM, domanda, (A.lavoro || A.aperta)) : "");
    const pagine = !opz.sistema && /https?:\/\//.test(domanda) ? await pagineIncollate(domanda).catch(() => "") : "";
    // 📚 v230 biblioteca: i pezzi giusti dei documenti caricati (mai quelli riservati alle IA online), con la pagina da citare
    const biblio = !opz.sistema && !opz.senzaBiblio && window.BIBLIO ? await BIBLIO.contesto(domanda).catch(() => "") : "";
    domanda = maschera(domanda + pagine + biblio, (A.lavoro || A.aperta)); // anche le pagine lette: un albo può contenere il nome del cliente
    const base = {
      systemInstruction: { parts: [{ text: opz.sistema ? opz.sistema + (opz.conNorme ? "\n\n" + contesto(trovati) : "") + (opz.senzaAnagrafica ? "" : istrAnagrafica((A.lavoro || A.aperta))) : istruzioni(f, contesto(trovati) + normeRecenti(domanda + " " + ((pratica(A.lavoro || A.aperta) || {}).note || ""))) + istrStudio(f) + istrNuove(f, opz, domOrig, tuttiM) + (opz.istr ? "\n\n=== COMPITO ===\n" + opz.istr : "") + (opz.parti && opz.parti.length ? "\n\nSono allegati documenti della pratica: leggili con attenzione e basati su di essi, citandone le parti rilevanti." : "") + (A.profondo ? "\n\nMODALITÀ APPROFONDITA: ragiona con cura su ogni aspetto, considera eccezioni, casi particolari e alternative prima di concludere." : "") + istrAnagrafica((A.lavoro || A.aperta)) + discorso + ((pratica((A.lavoro || A.aperta)) || {}).note ? "\n\n=== NOTE TECNICHE DELLA PRATICA (scritte dall'utente) ===\n" + maschera(pratica((A.lavoro || A.aperta)).note, (A.lavoro || A.aperta)) : "") }] },
      contents: [...storia, { role: "user", parts: [...(opz.parti || []), { text: domanda }] }],
      generationConfig: { temperature: 0.3, maxOutputTokens: 8192 },
    };
    if (A.chatCorrente && opz.chatD && opz.chatD === A.chatCorrente.uD && !A.chatCorrente.msgs) { try { A.chatCorrente.msgs = formatoOAI(base).msgs; } catch (e) {} }
    let errG;
    // per risparmiare Google: prima le riserve (OpenRouter, Groq), Google alla fine; ma documenti allegati e ricerca web vanno subito a Google
    const conDoc = (opz.parti || []).some((p) => p.inline_data || p.inlineData);
    // Gemini ULTIMA in tutta l'app (scelta di Francesco). Se serve il web, prima l'app cerca con Tavily/Jina (gratis) e passa i risultati
    // alle IA gratuite; solo se la ricerca gratuita non c'è o non trova niente, va a Gemini con la sua ricerca web, per non perdere la verifica.
    let primaRis = riserve() && get("ass_ordine", "riserve") === "riserve" && !conDoc, baseR = base, webR = [];
    if (primaRis && opz.web) {
      webR = haCercaWeb() ? await cercaWeb(opz.queryWeb || queryDa(domanda)).catch(() => []) : [];
      if (webR.length) baseR = { ...base, systemInstruction: { parts: [{ text: ((base.systemInstruction || {}).parts || []).map((x) => x.text || "").join("") + blocoWeb(webR) }] } };
      else primaRis = false;
    }
    if (primaRis) { try { const r = await rispondiRiserve(baseR, trovati, null, opz); if (webR.length) r.web = webR.map((w) => ({ title: w.title, uri: w.url })); return r; } catch (e) { if (e.message === "ANNULLATO") throw e; errG = e; } }
    if (key) { try { return await provaGemini(key, base, opz, trovati); } catch (e) { if (e.message === "ANNULLATO") throw e; if (!errG || e.message === "CHIAVE" || e.stato === 429) errG = e; } }
    if (riserve() && !primaRis) { try { return await rispondiRiserve(base, trovati, errG, opz); } catch (e) { if (e.message === "ANNULLATO") throw e; if (!errG || e.stato === 429) errG = e; } }
    throw errG || new Error("CHIAVE");
  }
  async function provaGemini(key, base, opz, trovati) {
    passo("Collegamento a Google…");
    const lista = await modelli(key);
    const salta = get("ass_skip", {});
    // prima il modello migliore (anche "pro"), poi i flash: il piano gratuito può non includere i pro
    const fl = lista.filter((m) => /flash/.test(m) && !/lite/.test(m)).slice(0, 2), pr = lista.filter((m) => /pro/.test(m)).slice(0, 1), li = lista.filter((m) => /lite/.test(m)).slice(0, 1);
    const ordine = (A.profondo ? [...pr, ...fl, ...li] : [...fl, ...pr, ...li]).filter((m) => !(salta[m] > Date.now()));
    if (!ordine.length && !riserve()) ordine.push(...lista.slice(0, 2));
    let ultimo;
    for (const m of ordine) {
      for (const web of (opz.web ? [true, false] : [false])) {
        if (A.annullato) throw new Error("ANNULLATO");
        try {
          passo(`Sto scrivendo la risposta (${m}${web ? ", con ricerca web" : ""})…`);
          const d = await chiama(key, m, web ? { ...base, tools: [{ google_search: {} }] } : base);
          const c = (d.candidates || [])[0] || {};
          const testo = ((c.content || {}).parts || []).map((p) => p.text || "").join("").trim();
          if (!testo) { ultimo = new Error(c.finishReason === "SAFETY" ? "Risposta bloccata dai filtri" : "Risposta vuota"); continue; }
          const webFonti = (((c.groundingMetadata || {}).groundingChunks) || []).map((g) => g.web).filter(Boolean).slice(0, 6);
          return { testo, modello: m, web: webFonti, trovati };
        } catch (e) {
          ultimo = e;
          if (e.message === "ANNULLATO") throw e;
          if (e.stato === 401 || (e.stato === 400 && /api key|API_KEY/i.test(e.message))) throw new Error("CHIAVE");
          if (web) { if (e.stato === 429 || e.stato === 400 || e.stato === 403) { put("ass_noweb", Date.now() + 6 * 36e5); continue; } }
          if (e.stato === 408) { salta[m] = Date.now() + 36e5; put("ass_skip", salta); }
          if (e.stato === 429 || e.stato === 404 || e.stato === 403) { salta[m] = Date.now() + (e.stato === 429 ? 36e5 : 7 * 864e5); put("ass_skip", salta); }
          break; // passa al modello successivo
        }
      }
    }
    if (!ultimo) { ultimo = new Error("Limite gratuito di Google raggiunto"); ultimo.stato = 429; }
    throw ultimo;
  }

  // ---------- IA di riserva: OpenRouter (modelli gratuiti :free) e Groq ----------
  // stesso formato di domanda (OpenAI): sistema + storia + domanda; i documenti allegati non passano (solo testo)
  function formatoOAI(base) {
    const tx = (parts) => (parts || []).map((p) => p.text || "").filter(Boolean).join("\n");
    const allegati = base.contents.some((c) => (c.parts || []).some((p) => p.inline_data || p.inlineData));
    const msgs = [], sys = tx((base.systemInstruction || {}).parts);
    if (sys) msgs.push({ role: "system", content: sys });
    for (const c of base.contents) { const t = tx(c.parts); if (t) msgs.push({ role: c.role === "model" ? "assistant" : "user", content: t }); }
    // 📷 per le IA che vedono le immagini (Cloudflare Gemma 4): stesse domande con le foto allegate; i PDF restano fuori
    let msgsV = null, soloFoto = true;
    if (allegati) {
      const ult = [...base.contents].reverse().find((c) => c.role !== "model" && (c.parts || []).some((x) => x.inline_data || x.inlineData));
      const foto = ((ult || {}).parts || []).map((x) => x.inline_data || x.inlineData).filter(Boolean);
      soloFoto = foto.every((f) => /^image\//.test(f.mime_type || f.mimeType || ""));
      const img = foto.filter((f) => /^image\//.test(f.mime_type || f.mimeType || "")).slice(0, 4).map((f) => ({ type: "image_url", image_url: { url: `data:${f.mime_type || f.mimeType};base64,${f.data}` } }));
      if (img.length) { msgsV = accorcia(msgs).map((m) => ({ ...m })); const k = msgsV.map((m) => m.role).lastIndexOf("user"); if (k >= 0) msgsV[k].content = [{ type: "text", text: msgsV[k].content }, ...img]; }
    }
    return { msgs: accorcia(msgs), allegati, msgsV, soloFoto };
  }
  // ✂️ richieste più corte (idee di free-claude-code e ponytail): stesso contenuto, meno testo inutile, così le richieste gratuite durano di più.
  // Istruzioni e domanda restano intere; si tolgono spazi doppi, si accorciano i messaggi lunghi vecchi della conversazione e, se serve, i più vecchi.
  function accorcia(msgs) {
    if (get("ass_corto", true) === false) return msgs;
    const prima = msgs.reduce((s, m) => s + m.content.length, 0);
    const pul = (t) => t.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").replace(/[ \t]{2,}/g, " ");
    const out = msgs.map((m, i) => { let c = pul(m.content); if (m.role !== "system" && i < msgs.length - 1 && c.length > 1500) c = c.slice(0, 1100) + "\n[…accorciato…]\n" + c.slice(-300); return { ...m, content: c }; });
    let tot = out.reduce((s, m) => s + m.content.length, 0);
    while (tot > 90000) { const j = out.findIndex((m, i) => m.role !== "system" && i < out.length - 1); if (j < 0) break; tot -= out[j].content.length; out.splice(j, 1); }
    const ris = prima - tot;
    if (ris > 0) { const r = get("ass_corto_ris", {}), g = new Date().toISOString().slice(0, 10); if (r.g !== g) { r.g = g; r.c = 0; } r.c += ris; r.tot = (r.tot || 0) + ris; put("ass_corto_ris", r); }
    return out;
  }
  // se l'elenco online non si carica: alcuni modelli gratuiti noti + "openrouter/free" (OpenRouter sceglie da solo un modello gratuito libero)
  const OR_RISERVA = ["google/gemma-4-31b-it:free", "nvidia/nemotron-3-ultra-550b-a55b:free", "deepseek/deepseek-chat-v3-0324:free", "meta-llama/llama-3.3-70b-instruct:free", "openai/gpt-oss-120b:free", "baidu/ernie-5.5-flash-preview:free", "openrouter/free"];
  const OR_AUTO = "openrouter/free", OR_TENTATIVI = 8; // modelli provati al massimo per domanda (ogni tentativo conta nelle 50/1000 richieste del giorno)
  const GROQ_MOD = ["openai/gpt-oss-120b", "qwen/qwen3-32b", "meta-llama/llama-4-scout-17b-16e-instruct", "openai/gpt-oss-20b"]; // riserva: l'elenco vero si legge online (Groq cambia spesso i modelli)
  const GROQ_PREF = [/gpt-oss-120b/i, /llama-4-maverick/i, /qwen3-32b|qwen-?3/i, /kimi|glm/i, /llama-4-scout/i, /llama-3\.3-70b/i, /gpt-oss-20b/i];
  const modelliGroq = (k) => modelliForn("groq", GQ, k, GROQ_PREF, GROQ_MOD);
  // preferiti per le risposte tecniche (i più grandi e affidabili prima); l'elenco dei gratuiti cambia spesso, quindi si legge online
  const OR_PREF = [/deepseek/, /qwen-?[34]/, /llama-?4|llama-3\.3-70b/, /nemotron-3-ultra|nemotron.*super/, /gpt-oss-120b/, /kimi|glm-?[45]|minimax/, /gemma-?4-31b|gemma-3-27b/, /mistral|magistral/, /hermes|ernie|ling|inkling|dots|flint|nemotron/];
  const taglia = (id) => { const m = id.match(/(\d+(?:\.\d+)?)b(?![a-z])/i); return m ? +m[1] : 0; };
  const nomeOR = (id) => id === OR_AUTO ? "OpenRouter sceglie (un gratuito a caso)" : id.replace(/:free$/, "");
  // elenco aggiornato dei modelli gratuiti di OpenRouter (pubblico, senza chiave), 12 ore in memoria
  async function modelliOR(forza) {
    const c = get("ass_or_mod2", null);
    if (!forza && c && Date.now() - c.t < 432e5 && (c.auto || []).length) return c;
    const r = await conTempo(OR + "/models", {}, 20000); if (!r.ok) throw new Error("Rete " + r.status);
    const pt = (id) => { const i = OR_PREF.findIndex((x) => x.test(id)); return i < 0 ? 99 : i; };
    const dati = (await r.json()).data || [];
    // a pagamento: pronti nel menu per quando ci sarà credito, mai usati in automatico. I più recenti delle famiglie principali.
    const FAM = [["Claude", /^anthropic\/claude/], ["GPT", /^openai\/(gpt|o\d)/], ["Gemini", /^google\/gemini/], ["DeepSeek", /^deepseek\//], ["Llama", /^meta(-llama)?\//], ["Qwen", /^qwen\//], ["Mistral", /^mistralai\//], ["Grok", /^x-ai\//], ["Kimi", /^moonshotai\//], ["GLM", /^(z-ai|thudm)\//]];
    const prezzo = (m) => +((m.pricing || {}).prompt || 0) * 1e6, prezzoOut = (m) => +((m.pricing || {}).completion || 0) * 1e6;
    const paga = [];
    for (const [fam, re] of FAM) dati.filter((m) => re.test(m.id) && !/:free$|:batch$|:extended$|:thinking$|guard|embed|image|audio|realtime|search/i.test(m.id) && prezzo(m) > 0 && ((m.architecture || {}).output_modalities || ["text"]).includes("text"))
      .sort((a, b) => (b.created || 0) - (a.created || 0)).slice(0, 3)
      .forEach((m) => paga.push({ id: m.id, fam, nome: (m.name || m.id).replace(/^[^:]+:\s*/, ""), ctx: m.context_length || 0, pin: prezzo(m), pout: prezzoOut(m) }));
    const tutti = dati
      .filter((m) => /:free$/.test(m.id) && ((m.architecture || {}).output_modalities || ["text"]).includes("text") && !/guard|embed|rerank|moderation/i.test(m.id))
      .sort((a, b) => pt(a.id) - pt(b.id) || (b.context_length || 0) - (a.context_length || 0))
      .map((m) => ({ id: m.id, nome: (m.name || m.id).replace(/\s*\(free\)\s*$/i, ""), ctx: m.context_length || 0 }));
    if (!tutti.length) throw new Error("Nessun modello gratuito");
    // giro automatico: niente modelli piccoli (sotto 8 miliardi), solo-codice o solo-immagini, contesto almeno 32 mila
    const auto = tutti.filter((m) => m.ctx >= 32000 && !/coder|code|vl\b|-vl|vision|omni|nano|tiny/i.test(m.id) && !(taglia(m.id) && taglia(m.id) < 8)).map((m) => m.id).slice(0, 16);
    auto.push(OR_AUTO);
    const o = { t: Date.now(), auto, tutti, paga }; put("ass_or_mod2", o); localStorage.removeItem("ass_or_mod");
    return o;
  }
  // 🌐 RICERCA WEB GRATUITA per le IA gratuite: Tavily (1000 ricerche al mese) e Jina (ricerca e lettura pagine), chiavi gratuite senza carta
  const queryDa = (t) => String(t || "").replace(/\[[^\]]*\]|https?:\/\/\S+|[«»"“”]/g, " ").replace(/\s+/g, " ").trim().slice(0, 200);
  const cacheW = {};
  async function cercaWeb(q) {
    q = queryDa(q); if (q.length < 4) return [];
    if (cacheW[q] && Date.now() - cacheW[q].t < 6 * 36e5) return cacheW[q].r;
    const salta = get("ass_skip", {}), tk = get(K.tkey, ""), jk = get(K.jkey, "");
    if (A.attesa) passo("🌐 Cerco sul web (fonti ufficiali)…");
    let r = [];
    // 🌐 v224: più fonti insieme (scelta di Francesco: più verifiche). Tavily, Exa e Firecrawl cercano IN PARALLELO, i risultati si uniscono
    // senza doppioni; Jina resta la riserva se non trova niente nessuno. Ogni servizio esaurito si salta fino al giorno dopo.
    const xk = get(K.xkey, ""), fk = get(K.fkey, "");
    const tavily = async () => { let r = []; if (tk && !(salta.tavily > Date.now())) {
      try {
        const x = await conTempo("https://api.tavily.com/search", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + tk }, body: JSON.stringify({ query: q, search_depth: "advanced", max_results: 6, include_answer: false, country: "italy" }) }, 30000);
        const d = await x.json().catch(() => ({})); contaUso("ricerca web", x.status, 0, "Tavily");
        if (x.ok) r = (d.results || []).map((w) => ({ title: w.title || w.url, url: w.url, content: String(w.content || "").slice(0, 1200) }));
        else if (x.status === 429 || x.status === 432 || x.status === 433) { salta.tavily = Date.now() + 864e5; put("ass_skip", salta); }
        else if (x.status === 401) { salta.tavily = Date.now() + 36e5; put("ass_skip", salta); }
      } catch (e) { if (e.message === "ANNULLATO") throw e; salta.tavily = Date.now() + 36e5; put("ass_skip", salta); }
    } return r; };
    const exa = async () => { if (!xk || salta.exa > Date.now()) return [];
      try { const x = await conTempo("https://api.exa.ai/search", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + xk }, body: JSON.stringify({ query: q, type: "instant", numResults: 6, userLocation: "IT", contents: { text: { maxCharacters: 1200 } } }) }, 30000);
        const d = await x.json().catch(() => ({})); contaUso("ricerca web", x.status, 0, "Exa");
        if (x.ok) return (d.results || []).map((w) => ({ title: w.title || w.url, url: w.url, content: String(w.text || w.summary || "").replace(/\s+/g, " ").slice(0, 1200) }));
        salta.exa = Date.now() + (x.status === 402 || x.status === 429 ? 864e5 : 36e5); put("ass_skip", salta);
      } catch (e) { if (e.message === "ANNULLATO") throw e; salta.exa = Date.now() + 36e5; put("ass_skip", salta); }
      return []; };
    const firecrawl = async () => { if (!fk || salta.firecrawl > Date.now()) return [];
      try { const x = await conTempo("https://api.firecrawl.dev/v2/search", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + fk }, body: JSON.stringify({ query: q, limit: 6, country: "IT", location: "Italy", sources: ["web"] }) }, 30000);
        const d = await x.json().catch(() => ({})); contaUso("ricerca web", x.status, 0, "Firecrawl");
        if (x.ok) return (((d.data || {}).web) || (Array.isArray(d.data) ? d.data : [])).map((w) => ({ title: w.title || w.url, url: w.url, content: String([w.description, ...(Array.isArray(w.highlights) ? w.highlights : [])].filter(Boolean).join(" ")).replace(/\s+/g, " ").slice(0, 1200) }));
        salta.firecrawl = Date.now() + (x.status === 402 || x.status === 429 ? 864e5 : 36e5); put("ass_skip", salta);
      } catch (e) { if (e.message === "ANNULLATO") throw e; salta.firecrawl = Date.now() + 36e5; put("ass_skip", salta); }
      return []; };
    const parti = await Promise.all([tavily(), exa(), firecrawl()]), visti = new Set(), da = [];
    for (let i = 0; i < 6; i++) for (const [n, P] of parti.entries()) { const w = P[i]; const u = w && String(w.url || "").replace(/[#?].*$/, "").replace(/\/$/, ""); if (w && u && !visti.has(u)) { visti.add(u); r.push(w); if (!da.includes(n)) da.push(n); } }
    r = r.slice(0, 9); A.webDa = da.map((n) => ["Tavily", "Exa", "Firecrawl"][n]);
    if (!r.length && jk && !(salta.jina > Date.now())) {
      try {
        const x = await conTempo("https://s.jina.ai/?q=" + encodeURIComponent(q) + "&gl=IT&hl=it", { headers: { Authorization: "Bearer " + jk, Accept: "application/json", "X-Retain-Images": "none" } }, 40000);
        const d = await x.json().catch(() => ({})); contaUso("ricerca web", x.status, ((d.meta || {}).usage || {}).tokens || 0, "Jina");
        if (x.ok) A.webDa = ["Jina"], r = (d.data || []).slice(0, 6).map((w) => ({ title: w.title || w.url, url: w.url, content: String(w.content || w.description || "").replace(/\s+/g, " ").slice(0, 1200) }));
        else if (x.status === 429 || x.status === 402) { salta.jina = Date.now() + 864e5; put("ass_skip", salta); }
      } catch (e) { if (e.message === "ANNULLATO") throw e; salta.jina = Date.now() + 36e5; put("ass_skip", salta); }
    }
    r = r.filter((w) => /^https?:\/\//.test(w.url || ""));
    // 📖 v210: se la fonte ufficiale migliore ha solo due righe (pagina fatta in JavaScript), la si legge intera col browser del ponte
    if (ponte() && get("ass_browser_ok", false)) { const w = r.find((x) => /\.gov\.it|comune\.|regione\.campania|normattiva|gazzettaufficiale|agenziaentrate|\.edu\.it|provincia\./i.test(x.url) && String(x.content || "").length < 400);
      if (w) { try { const p = await leggiPagina(w.url); if (p && p.testo) { w.content = p.testo.replace(/\s+/g, " ").slice(0, 3000); w.letta = true; } } catch (e) { if (e.message === "ANNULLATO") throw e; } } }
    cacheW[q] = { t: Date.now(), r }; return r;
  }
  const blocoWeb = (L) => `\n\n=== RISULTATI DI UNA RICERCA WEB FATTA ORA (${oggi()}) ===\nUsali per verificare e aggiornare quello che sai: se contraddicono le tue conoscenze, prevalgono loro (preferisci le fonti ufficiali: .gov.it, Gazzetta Ufficiale, Normattiva, Agenzia delle Entrate, GSE, ENEA, Regione Campania, Comuni). Cita la fonte col codice [W1], [W2]… e non inventare fonti che non sono qui.\n${(window.Difesa ? window.Difesa.AVVISO + "\n" : "")}${L.map((w, i) => `[W${i + 1}] ${w.title} — ${w.url} (letta il ${new Date().toLocaleDateString("it-IT")})\n${window.Difesa ? window.Difesa.racchiudi(w.content, w.url).testo : w.content}`).join("\n\n")}`;
  // SambaNova (gratis, ~20 richieste al giorno per modello) e Cohere (gratis, ~1000 al mese): elenco letto con la chiave, un giorno in memoria
  const SN_MOD = ["gpt-oss-120b", "DeepSeek-V3.1", "Meta-Llama-3.3-70B-Instruct", "Llama-4-Maverick-17B-128E-Instruct", "gemma-4-31B-it"];
  const ZA_MOD = ["glm-4.7-flash", "glm-4.5-flash"]; // Z.ai: modelli Flash gratuiti
  const CO_MOD = ["command-a-03-2025", "command-r-plus-08-2024", "command-r-08-2024"];
  async function modelliForn(id, url, key, pref, riserva) {
    const c = get("ass_mod_" + id, null);
    if (c && Date.now() - c.t < 864e5 && c.lista.length) return c.lista;
    if (modFallito(id)) return riserva;
    try {
      const r = await conTempo(url + "/models", { headers: { Authorization: "Bearer " + key } }, 15000); if (!r.ok) throw new Error();
      const pt = (x) => { const i = pref.findIndex((re) => re.test(x)); return i < 0 ? 99 : i; };
      const lista = ((await r.json()).data || []).map((m) => m.id).filter((x) => x && !/embed|whisper|rerank|guard|vision|vl\b|-vl|tts|audio|image|8b|1b|3b/i.test(x)).sort((a, b) => pt(a) - pt(b)).slice(0, 6);
      if (!lista.length) throw new Error();
      put("ass_mod_" + id, { t: Date.now(), lista }); return lista;
    } catch (e) { modKO[id] = Date.now(); return riserva; }
  }
  // ordine dei modelli per questa domanda: quello scelto da Francesco per primo, poi il giro automatico
  async function listaOR() {
    const el = modFallito("openrouter") ? { auto: get("ass_or_mod2", {}).auto || OR_RISERVA } : await modelliOR().catch(() => { modKO.openrouter = Date.now(); return { auto: (get("ass_or_mod2", {}) || {}).auto || OR_RISERVA }; }), sc = get("ass_omod", "");
    return sc ? [sc, ...el.auto.filter((x) => x !== sc)] : el.auto;
  }
  const RX_ERRIA = /(more than your balance|insufficient (balance|funds|credit|quota)|top[- ]?up|out of credits?|no credits? (left|remaining)|credits? (are )?(required|exhausted)|payment required|exceeded your (current )?quota|quota (exceeded|has been)|rate limit (exceeded|reached)|this request needs about|enter\.pollinations|pollen balance|saldo insufficiente|crediti insufficienti)/i;
  window.RX_ERRIA = RX_ERRIA;
  async function chiamaOAI(url, key, modello, msgs, extraH, maxTok, ms, segnale) {
    const r = await conTempo(url + "/chat/completions", { method: "POST", headers: { "Content-Type": "application/json", ...(key ? { Authorization: "Bearer " + key } : {}), ...extraH }, body: JSON.stringify({ model: modello, messages: msgs, temperature: 0.3, max_tokens: maxTok }) }, ms || 90000, segnale);
    const d = await r.json().catch(() => ({}));
    contaUso(modello, r.status, (d.usage || {}).total_tokens, { [OR]: "OpenRouter", [GQ]: "Groq", [SN]: "SambaNova", [CO]: "Cohere", [ZA]: "Z.ai", [cfURL() || "-"]: "Cloudflare" }[url] || (url === omniURL() ? "OmniRoute" : (EXTRA.find((x) => x.url === url) || {}).nome || ""));
    const err = d.error || (((d.choices || [])[0] || {}).error);
    if (!r.ok || err) { const em = err && (err.message || err); const e = new Error(typeof em === "string" ? em : "Errore " + r.status); e.stato = r.ok ? +((err || {}).code) || 500 : r.status; throw e; }
    const tx = ((((d.choices || [])[0] || {}).message || {}).content || "").replace(/<think>[\s\S]*?<\/think>/g, "").trim();
    // v389: certi fornitori rispondono 200 con un messaggio di errore al posto della risposta (saldo, crediti, quota): non è mai una risposta, si tratta come errore e parte l'IA dopo
    if (tx.length < 700 && RX_ERRIA.test(tx)) { const e = new Error("risposta di errore del fornitore"); e.stato = /balance|credit|top.?up|payment|billing|pollen|needs about|saldo|crediti/i.test(tx) ? 402 : 429; throw e; }
    return tx;
  }
  async function rispondiRiserve(base, trovati, errG, opz = {}) {
    const { msgs, allegati, msgsV, soloFoto } = formatoOAI(base), salta = get("ass_skip", {}), forn = [];
    const domani = () => { const d = new Date(); d.setUTCHours(24, 0, 5, 0); return d.getTime(); }; // OpenRouter azzera il conteggio a mezzanotte UTC
    const wu = omniURL(); if (wu && !(salta.omniroute > Date.now())) forn.push(["OmniRoute", "omniroute", wu, get(K.wkey, ""), [get(K.wmod, "") || "auto"], {}, 4096]); // per prima: sceglie lei tra tante IA gratuite
    // 🔑🔑 ogni chiave è un giro a sé: la 2ª chiave (id «groq#2») entra quando la 1ª ha finito le richieste del giorno
    const idK = (id, i) => (i ? id + "#" + (i + 1) : id);
    const usabile = (id, kn) => chiaviDi(kn).some((kk, i) => !(salta[idK(id, i)] > Date.now()));
    const metti = (nome, id, kn, url, lista, h, mt) => chiaviDi(kn).forEach((kk, i) => { if (!(salta[idK(id, i)] > Date.now())) forn.push([i ? `${nome} (chiave ${i + 1})` : nome, idK(id, i), url, kk, lista, h, mt]); });
    // ⚡ gli elenchi dei modelli si leggono tutti insieme (prima uno dopo l'altro, fino a 15 s ciascuno)
    const exL = EXTRA.filter(usaExtra), [lOR, lEx, lGq, lCo] = await Promise.all([
      usabile("openrouter", "okey") ? listaOR() : null,
      Promise.all(exL.map((x) => modelliEx(x))),
      usabile("groq", "gkey") ? modelliGroq(chiaviDi("gkey")[0]) : null,
      usabile("cohere", "ckey") ? modelliForn("cohere", CO, chiaviDi("ckey")[0], [/command-a(?!.*(vision|reason))/i, /command-r-plus/i, /command-r/i], CO_MOD).then((l) => l.slice(0, 2)) : null]);
    if (lOR) metti("OpenRouter", "openrouter", "okey", OR, lOR, { "HTTP-Referer": location.origin + location.pathname, "X-Title": "Rassegna" }, 8192);
    // ☁️ IA di Cloudflare nel tuo Worker: gratis, niente chiavi (password dell'ufficio). Con le foto allegate va per prima: le sa guardare.
    if (cfOn() && !(salta.cloudflare > Date.now())) forn.push(["Cloudflare", "cloudflare", cfURL(), get("ass_h24_pw", "") || "", msgsV && soloFoto ? CF_MOD : CF_TESTO, {}, 4096]);
    // 🔀 OmniRoute dentro l'app: tutte le IA gratuite del suo elenco, subito dopo OpenRouter
    exL.forEach((x, i) => {
      if (x.k && chiaviDi(x.k).length) { if (usabile(x.id, x.k)) metti(x.nome, x.id, x.k, x.url, lEx[i], {}, 4096); }
      else if (!(salta[x.id] > Date.now())) forn.push([x.nome, x.id, x.url, x.anon || "", lEx[i], {}, 4096]);
    });
    if (lGq) metti("Groq", "groq", "gkey", GQ, lGq, {}, 4096);
    if (usabile("zai", "zkey")) metti("Z.ai GLM", "zai", "zkey", ZA, ZA_MOD, {}, 4096);
    if (lCo) metti("Cohere", "cohere", "ckey", CO, lCo, {}, 4096);
    // 🎯 IA giusta per il lavoro giusto (idea di free-claude-code): i lavori leggeri (giardiniere, traduzioni, regia, scelta dei colleghi)
    // non consumano le 50 richieste di OpenRouter, che restano per pareri, vantaggi e lavori con ricerca web
    // 💬 v224 (scelta di Francesco): le richieste di OpenRouter restano per lui. Quando aspetta lui (chat, tasti che ha toccato) OpenRouter va per prima;
    // i lavori automatici (caffè, cervelli, vantaggi, amico…) usano prima Groq, Cloudflare, NVIDIA e le altre, e OpenRouter solo per ultima.
    const perTe = !!(opz.chatD || opz.perTe || A.attesa), orDietro = !!opz.leggero || (!perTe && get("ass_or_per_te", true) !== false);
    const fisse = forn.filter((f) => f[1] === "omniroute" || (bid(f[1]) === "openrouter" && !orDietro)), inFondo = orDietro ? forn.filter((f) => bid(f[1]) === "openrouter") : [];
    let resto = forn.filter((f) => !fisse.includes(f) && !inFondo.includes(f));
    // 🧠 giro che impara: dopo OpenRouter (che Francesco vuole per prima) le altre in ordine di affidabilità e velocità degli ultimi 7 giorni
    if (get("ass_impara", true)) { const setC = settoreCorrente(opz); resto = resto.map((f, i) => [f, punteggioPer(bid(f[1]), opz, setC), i]).sort((a, b) => b[1] - a[1] || a[2] - b[2]).map((x) => x[0]); }
    // ⚡ v224 corsia veloce: per le domande brevi di Francesco parte SUBITO anche un'IA rapida (Groq è la più veloce), insieme a OpenRouter
    const ultimaD = String((msgs.slice(-1)[0] || {}).content || "");
    const veloce = perTe && !opz.lungo && !allegati && !opz.leggero && !opz.nogara && get("ass_veloce", true) !== false && ultimaD.length < 600;
    if (veloce) { const g = resto.findIndex((f) => bid(f[1]) === "groq"); if (g > 0) resto.unshift(...resto.splice(g, 1)); }
    forn.splice(0, forn.length, ...fisse, ...resto, ...inFondo);
    if (opz.solo) { const sol = forn.filter((f) => bid(f[1]) === opz.solo); forn.splice(0, forn.length, ...sol); } // 📝 v229 esame: una sola IA alla volta
    if (msgsV && soloFoto) { const k = forn.findIndex((f) => f[1] === "cloudflare"); if (k > 0) forn.unshift(...forn.splice(k, 1)); }
    // 🔍 doppio controllo: il controllore deve essere un'IA DIVERSA da quella che ha scritto (stesso fornitore = stessi errori)
    const base0 = (n) => String(n).split(" · ")[0].replace(/ \(chiave \d+\)$/, "").toLowerCase();
    if (opz.evita) { const ev = base0(opz.evita), alt = forn.filter((f) => base0(f[0]) !== ev); if (alt.length) forn.splice(0, forn.length, ...alt); }
    // ⚖️ 4 voci: ogni voce parte da un fornitore diverso, così i punti di vista non vengono tutti dalla stessa IA
    if (opz.giro && forn.length > 1) { const k = opz.giro % forn.length; forn.push(...forn.splice(0, k)); }
    const perche = !errG ? "" : errG.stato === 429 ? "Google ha finito le richieste gratuite: " : "Google non risponde: ";
    let ultimo;
    // ⚡ GARA tra le IA (come chi aspetta su WhatsApp, non si resta appesi): si parte con la prima; se dopo pochi secondi non ha
    // ancora risposto parte in parallelo un'IA di un altro fornitore e vince la prima risposta buona (l'altra viene fermata).
    // Prima: una alla volta, fino a 90 s ciascuna. Documenti lunghi: attesa più lunga e niente gara.
    const coda = [], fermi = new Set();
    for (const [nome, idk, url, k, lista, h, mt] of forn) {
      const id = bid(idk), sc = id === "openrouter" ? get("ass_omod", "") : "", mk = (x) => (idk === id ? x : idk + "|" + x); // i limiti per modello valgono per chiave
      lista.filter((x) => (x === sc && !aPagamento(x)) || !(salta[mk(x)] > Date.now())).slice(0, id === "openrouter" ? OR_TENTATIVI : 99).forEach((m) => coda.push({ nome, idk, url, k, m, h, mt, id, mk, sc }));
    }
    // ⚡ v224: la seconda IA entra dopo 4 s (8 s per i lavori leggeri) invece di 10/20, e una terza dopo altri 4 s: vince la prima risposta buona
    const lungo = !!opz.lungo || allegati, TMAX = lungo ? 90000 : 45000, GARA = lungo || opz.nogara ? 0 : (opz.leggero ? 8000 : 4000), MAXG = 3;
    const fine = new AbortController(), inCorso = new Set(), tGara = Date.now();
    const gestisci = (t, e) => {
      const { id, idk, m, mk } = t;
      voto(id, false);
      if (e.stato === 0 && id === "omniroute") { salta[idk] = Date.now() + 5 * 6e4; put("ass_skip", salta); fermi.add(idk); return; } // OmniRoute spento: lo salta per 5 minuti
      if ((e.stato === 0 || e.stato === 1113) && id !== "openrouter" && id !== "groq") { salta[idk] = Date.now() + 36e5; put("ass_skip", salta); fermi.add(idk); return; } // il telefono non riesce a raggiungerla (rete o blocco del browser)
      if (id === "omniroute" && (e.stato === 503 || e.stato === 502 || e.stato === 429)) { salta[idk] = Date.now() + 15 * 6e4; put("ass_skip", salta); fermi.add(idk); return; }
      if (id === "cloudflare" && (e.stato === 429 || e.stato === 404 || e.stato === 401)) { if (e.stato === 404) put("ass_cf_ok", false); salta[idk] = e.stato === 429 ? domani() : Date.now() + 36e5; put("ass_skip", salta); fermi.add(idk); return; } // neuroni del giorno finiti, o associazione AI tolta
      if (e.stato === 402 && id === "pollinations") { salta[idk] = domani(); put("ass_skip", salta); put("ass_motivo", Object.assign(get("ass_motivo", {}), { pollinations: "saldo insufficiente" })); fermi.add(idk); return; } // v389: senza saldo non rispondono nemmeno gli alias «openai»: si salta tutto il fornitore fino a domani // v224: un modello che vuole pollen comprato si salta, gli altri gratuiti restano
      if (e.stato === 429 && id === "kilo") { salta[idk] = Date.now() + 2 * 6e4; put("ass_skip", salta); fermi.add(idk); return; } // Kilo: il limite è sull'account, non sul modello
      if (e.stato === 429 && id === "sambanova" && /day|daily/i.test(e.message)) { salta[mk(m)] = domani(); put("ass_skip", salta); return; }
      if (e.stato === 429 && id === "cohere" && /day|daily|month|trial|quota/i.test(e.message)) { salta[idk] = domani(); put("ass_skip", salta); fermi.add(idk); return; }
      if (id === "openrouter" && aPagamento(m) && (e.stato === 402 || e.stato === 403)) { salta[mk(m)] = Date.now() + 6 * 36e5; put("ass_skip", salta); A.notaPaga = "💰 Il modello a pagamento scelto non ha risposto (servono crediti su OpenRouter): ho usato un modello gratuito."; return; }
      if (e.stato === 401 || e.stato === 402 || (e.stato === 403 && id !== "openrouter")) { salta[idk] = Date.now() + (e.stato === 402 ? domani() - Date.now() : 36e5); put("ass_skip", salta); fermi.add(idk); return; }
      if (e.stato === 429 && id === "openrouter" && /per.?day|daily|giorn/i.test(e.message)) { salta[idk] = domani(); put("ass_skip", salta); fermi.add(idk); return; }
      if (e.stato === 429 && id === "openrouter" && /per.?min/i.test(e.message)) { salta[idk] = Date.now() + 65000; put("ass_skip", salta); fermi.add(idk); return; } // 20 al minuto: si aspetta un minuto
      if (e.stato === 429 || e.stato === 408) salta[mk(m)] = Date.now() + 36e5;
      else if (e.stato === 404) salta[mk(m)] = Date.now() + 7 * 864e5;
      else if (e.stato === 400) salta[mk(m)] = Date.now() + 864e5;
      put("ass_skip", salta);
    };
    const prendi = (diverso) => {
      const ok = (t) => !fermi.has(t.idk) && !((t.m !== t.sc || aPagamento(t.m)) && salta[t.mk(t.m)] > Date.now());
      for (let i = 0; i < coda.length; i++) { const t = coda[i]; if (!ok(t)) { coda.splice(i--, 1); continue; } if (diverso && [...inCorso].some((x) => x.id === t.id)) continue; coda.splice(i, 1); return t; }
      return null;
    };
    return await new Promise((risolvi, rifiuta) => {
      let finito = false, timer = null;
      const chiudi = (fn, v) => { if (finito) return; finito = true; clearTimeout(timer); fine.abort(); fn(v); };
      const lancia = (diverso) => {
        if (finito) return;
        if (A.annullato) return chiudi(rifiuta, new Error("ANNULLATO"));
        const t = prendi(diverso);
        if (!t) { if (!inCorso.size) chiudi(rifiuta, ultimo || new Error("Nessuna risposta")); return; }
        inCorso.add(t); const t0 = Date.now();
        passo(inCorso.size > 1 ? (veloce && Date.now() - tGara < 1500 ? `Provo insieme ${t.nome} (${nomeOR(t.m)}) per fare prima…` : `Ci mette troppo: provo in parallelo anche ${t.nome} (${nomeOR(t.m)})…`) : `${perche}rispondo con ${t.nome} (${nomeOR(t.m)})…`);
        chiamaOAI(t.url, t.k, t.m, window.Regia && opz.chatD && !opz.istr && !opz.lungo && !opz.sistema && !opz.revisione ? window.Regia.adatta(t.id === "cloudflare" && msgsV ? msgsV : msgs, t.id, t.m) : (t.id === "cloudflare" && msgsV ? msgsV : msgs), t.h, t.mt, TMAX, fine.signal).then((testo) => {
          inCorso.delete(t); if (finito) return;
          if (!testo) { ultimo = new Error("Risposta vuota"); voto(t.id, false, Date.now() - t0); return lancia(); }
          voto(t.id, true, Date.now() - t0);
          const nota = (A.notaPaga && aPagamento(get("ass_omod", "")) ? A.notaPaga + "\n\n" : "") + (allegati && !(t.id === "cloudflare" && msgsV && soloFoto) ? "📎 _Risposta dell'IA di riserva: legge solo il testo, non i documenti allegati. Per l'analisi dei documenti riprova quando torna Gemini._\n\n" : ""); A.notaPaga = "";
          chiudi(risolvi, { testo: nota + testo, modello: `${t.nome} · ${t.m === OR_AUTO ? "scelta automatica" : nomeOR(t.m)}`, web: [], trovati });
        }, (e) => {
          inCorso.delete(t); if (finito) return;
          ultimo = e; if (e.message === "ANNULLATO") return chiudi(rifiuta, e);
          gestisci(t, e); lancia();
        });
        if (GARA) { clearTimeout(timer); timer = setTimeout(() => { if (!finito && inCorso.size < MAXG) lancia(true); }, GARA); }
      };
      lancia();
      if (veloce && !finito) lancia(true);
    });
  }

  // ---------- testo formattato ----------
  function md(t, trovati) {
    const cit = (s) => s.replace(/\[([NAB])(\d+)\]/g, (x, k, i) => {
      const L = k === "N" ? trovati.news : k === "A" ? trovati.atti : trovati.bandi, o = L && L[i - 1];
      if (!o) return "";
      return k === "N" ? `<a class="ass-cit" data-anews="${esc(o.id)}">${k}${i}</a>` : (/^https?:\/\//i.test(o.link || "") ? `<a class="ass-cit" href="${esc(o.link)}" target="_blank" rel="noopener">${k}${i}</a>` : `${k}${i}`);
    });
    const inl = (s) => cit(esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<i>$2</i>").replace(/`([^`]+)`/g, "<code>$1</code>"));
    const out = []; let lista = null;
    const chiudi = () => { if (lista) { out.push(`</${lista}>`); lista = null; } };
    for (const r of t.split("\n")) {
      const l = r.trimEnd();
      let m;
      if ((m = l.match(/^#{1,4}\s+(.*)/))) { chiudi(); out.push(`<h4>${inl(m[1])}</h4>`); }
      else if ((m = l.match(/^\s*[-*•]\s+(.*)/))) { if (lista !== "ul") { chiudi(); out.push("<ul>"); lista = "ul"; } out.push(`<li>${inl(m[1])}</li>`); }
      else if ((m = l.match(/^\s*\d+[.)]\s+(.*)/))) { if (lista !== "ol") { chiudi(); out.push("<ol>"); lista = "ol"; } out.push(`<li>${inl(m[1])}</li>`); }
      else if (!l.trim()) chiudi();
      else { chiudi(); out.push(`<p>${inl(l)}</p>`); }
    }
    chiudi();
    return out.join("");
  }

  // ---------- interfaccia ----------
  function opzioniOR() {
    const c = get("ass_or_mod2", null), sc = get("ass_omod", ""), tutti = (c && c.tutti) || [];
    if (!c && get(K.okey, "")) setTimeout(() => modelliOR().then(riempiOR).catch(() => {}), 0);
    const op = (v, t) => `<option value="${esc(v)}"${v === sc ? " selected" : ""}>${esc(t)}</option>`;
    return op("", "🔄 Automatico: sceglie l'app e cambia se uno è occupato") + op(OR_AUTO, "🎲 Lascia scegliere a OpenRouter") +
      (sc && sc !== OR_AUTO && !tutti.some((m) => m.id === sc) ? op(sc, nomeOR(sc)) : "") +
      `<optgroup label="🆓 Gratuiti (${tutti.length})">` + tutti.map((m) => op(m.id, `${m.nome}${m.ctx ? ` · ${Math.round(m.ctx / 1000)}k` : ""}`)).join("") + "</optgroup>" +
      (((c && c.paga) || []).length ? `<optgroup label="💰 A pagamento: servono crediti OpenRouter">` + c.paga.map((m) => op(m.id, `💰 ${m.fam} · ${m.nome} · ${prz(m.pin)}/${prz(m.pout)} $ per milione`)).join("") + "</optgroup>" : "");
  }
  const prz = (x) => (x < 1 ? x.toFixed(2) : x < 10 ? x.toFixed(1) : Math.round(x)).toString().replace(".", ",");
  const aPagamento = (id) => id && id !== OR_AUTO && !/:free$/.test(id);
  function riempiOR() { const s = $("#ass-omod"); if (s) { const v = s.value; s.innerHTML = opzioniOR(); if (v) s.value = v; } }
  async function provaOR() {
    const info = (A.esitoOR && $("#ass-esito-openrouter")) || $("#ass-orinfo"), k = (($("#ass-okey") || {}).value || "").replace(/\s+/g, "") || get(K.okey, ""), m = (($("#ass-omod") || {}).value) || (await listaOR())[0];
    const scrivi = (h) => { if (info) info.innerHTML = h; };
    if (!k) { scrivi("Prima incolla la chiave OpenRouter."); return; }
    scrivi(`⏳ Provo ${esc(nomeOR(m))}…`);
    let piano = "";
    try { const r = await fetch(OR + "/key", { headers: { Authorization: "Bearer " + k } }); const d = ((await r.json().catch(() => ({}))).data) || {}; if (r.ok) piano = d.is_free_tier === false ? "Hai fatto la ricarica: fino a 1000 richieste gratuite al giorno." : "Piano gratuito: 50 richieste al giorno."; else if (r.status === 401) { scrivi("❌ La chiave OpenRouter non è valida."); return; } } catch (e) {}
    const t0 = Date.now();
    try {
      const txt = await chiamaOAI(OR, k, m, [{ role: "user", content: "Rispondi in italiano in una sola frase: chi sei e quale modello sei?" }], { "HTTP-Referer": location.origin + location.pathname, "X-Title": "Rassegna" }, 200);
      scrivi(`✅ <b>${esc(nomeOR(m))}</b> risponde in ${((Date.now() - t0) / 1000).toFixed(1)} s: «${esc((txt || "(risposta vuota)").slice(0, 300))}»<br>${piano}`);
    } catch (e) {
      const perche = e.stato === 402 || (e.stato === 403 && aPagamento(m)) ? "è a pagamento e sul conto OpenRouter non ci sono crediti: si attiverà dopo la ricarica" : e.stato === 429 ? (/per.?day|daily/i.test(e.message) ? "finite le richieste gratuite di oggi (ripartono all'1 di notte)" : "occupato in questo momento, riprova tra poco o scegline un altro") : e.stato === 404 ? "non è più gratuito o non esiste più: tocca 🔄 Aggiorna l'elenco" : e.stato === 401 ? "chiave non valida" : e.stato === 408 ? "troppo lento, non ha risposto in tempo" : e.message;
      scrivi(`❌ ${esc(nomeOR(m))}: ${esc(perche)}.<br>${piano}`);
    }
  }
  async function provaForn(id) {
    const out = $("#ass-esito-" + id) || $("#ass-provaf"), scrivi = (h) => { if (out) out.innerHTML = h; };
    if (id === "omniroute") { const u = (($("#ass-wurl") || {}).value || "").trim(), k = (($("#ass-wkey") || {}).value || "").replace(/\s+/g, ""), md = (($("#ass-wmod") || {}).value || "").trim(); if (u) put(K.wurl, u); if (k) put(K.wkey, k); if ($("#ass-wmod")) put(K.wmod, md); }
    if (id === "cloudflare") {
      if (!ponte()) { scrivi("Prima crea il ponte e incolla il suo indirizzo (passo 8)."); return; }
      scrivi("⏳ Provo l'IA di Cloudflare nel tuo Worker…"); const t0 = Date.now();
      try { const d = await (await conTempo(ponte() + "/", {}, 15000)).json(); segnaCF(d); if (!d.ai) { scrivi("Prima aggiungi nel Worker l'associazione «Workers AI» chiamata AI (passo 4 dell'ufficio) e ricopia il codice del ponte."); return; }
        const txt = await chiamaOAI(cfURL(), get("ass_h24_pw", "") || "", CF_MOD[0], [{ role: "user", content: "Rispondi in italiano in una sola frase: chi sei e quale modello sei?" }], {}, 200);
        const sk = get("ass_skip", {}); delete sk.cloudflare; put("ass_skip", sk); scrivi(`✅ <b>Cloudflare</b> funziona (${esc(CF_MOD[0].replace("@cf/", ""))}, ${((Date.now() - t0) / 1000).toFixed(1)} s): «${esc((txt || "(risposta vuota)").slice(0, 300))}»`); }
      catch (e) { scrivi(`❌ Cloudflare: ${esc(e.stato === 401 ? "password dell'ufficio diversa: tocca 🏢 Collega l'ufficio" : e.stato === 429 ? "neuroni gratuiti di oggi finiti, riprende domani" : e.stato === 0 ? "il ponte non risponde" : e.message)}`); }
      return;
    }
    const ex = EXTRA.find((x) => x.id === id);
    if (ex) { const out2 = $("#ass-esito-" + id) || $("#ass-provaf"), scr = (h) => { if (out2) out2.innerHTML = h; }; const kk = ex.k ? ((($("#ass-" + ex.k) || {}).value || "").replace(/\s+/g, "") || get(K[ex.k], "")) : "";
      if (!kk && !ex.libera) { scr(`Prima incolla la chiave ${ex.nome}.`); return; }
      scr(`⏳ Provo ${ex.nome}${kk ? "" : " senza chiave"}…`); const t0 = Date.now();
      try { if (ex.online) localStorage.removeItem("ass_mod_" + ex.id); const mods = await modelliEx(ex); let mUs = mods[0], txt, ul;
        for (const x of mods.slice(0, 3)) { mUs = x; try { txt = await chiamaOAI(ex.url, kk || ex.anon || "", x, [{ role: "user", content: "Rispondi in italiano in una sola frase: chi sei e quale modello sei?" }], {}, 200); ul = null; break; } catch (e) { ul = e; if (!(e.stato === 404 || e.stato === 400 || /not exist|not found|unavailable|decommission/i.test(e.message))) throw e; } }
        if (ul) throw ul; const sk = get("ass_skip", {}); delete sk[ex.id]; put("ass_skip", sk); scr(`✅ <b>${ex.nome}</b> funziona dal telefono (${esc(mUs)}, ${((Date.now() - t0) / 1000).toFixed(1)} s): «${esc((txt || "(risposta vuota)").slice(0, 300))}»${mods.length > 1 ? `<br>Modelli gratuiti nel giro: ${mods.length} (${esc(mods.slice(0, 4).join(", "))}${mods.length > 4 ? "…" : ""})` : ""}`); }
      catch (e) { scr(`❌ ${ex.nome}: ${esc(e.stato === 401 || e.stato === 403 ? (kk ? "chiave non valida" : "senza chiave non risponde: prendi la chiave gratuita") : e.stato === 429 ? "richieste gratuite finite per ora, riprova tra poco" : e.stato === 0 ? "questo servizio non accetta chiamate dalle app nel browser, oppure manca la rete: l'app lo salta da sola" : e.stato === 408 ? "troppo lento, non ha risposto in tempo" : e.message)}.`); }
      return; }
    const D = { omniroute: ["OmniRoute", omniURL(), "#ass-wkey", K.wkey, () => [get(K.wmod, "") || "auto"]], zai: ["Z.ai", ZA, "#ass-zkey", K.zkey, () => ZA_MOD], groq: ["Groq", GQ, "#ass-gkey", K.gkey, (k) => { localStorage.removeItem("ass_mod_groq"); return modelliGroq(k); }], sambanova: ["SambaNova", SN, "#ass-skey", K.skey, (k) => modelliForn("sambanova", SN, k, [/gpt-oss-120b/i, /deepseek-v3/i, /llama-3\.3-70b/i], SN_MOD)], cohere: ["Cohere", CO, "#ass-ckey", K.ckey, (k) => modelliForn("cohere", CO, k, [/command-a(?!.*(vision|reason))/i, /command-r-plus/i], CO_MOD)] }[id];
    if (!D) return; const [nome, url, campo, kk, mods] = D, k = (($(campo) || {}).value || "").replace(/\s+/g, "") || get(kk, "");
    if (id === "omniroute" && !url) { scrivi("Prima scrivi l'indirizzo di OmniRoute (per esempio localhost:20128)."); return; }
    if (!k && id !== "omniroute") { scrivi(`Prima incolla la chiave ${nome}.`); return; }
    scrivi(`⏳ Provo ${nome}…`); const L = await mods(k); let m = L[0], t0 = Date.now();
    // se un modello non esiste più (404/400) si prova il successivo: la chiave può essere buona anche se un nome è vecchio
    const provaM = async (msgs, mt) => { let ul; for (const x of L.slice(0, 3)) { m = x; t0 = Date.now(); try { return await chiamaOAI(url, k, x, msgs, {}, mt); } catch (e) { ul = e; if (!(e.stato === 404 || e.stato === 400 || /not exist|not found|unavailable|decommission/i.test(e.message))) throw e; } } throw ul; };
    try { const txt = await provaM([{ role: "user", content: "Rispondi in italiano in una sola frase: chi sei e quale modello sei?" }], 200); scrivi(`✅ <b>${nome}</b> funziona (${esc(m)}, ${((Date.now() - t0) / 1000).toFixed(1)} s): «${esc((txt || "(risposta vuota)").slice(0, 300))}»`); }
    catch (e) { scrivi(`❌ ${nome}: ${esc(e.stato === 401 || e.stato === 403 ? "chiave non valida" : e.stato === 429 ? "richieste gratuite finite per ora" : e.stato === 0 ? (id === "omniroute" ? "non lo trovo: controlla che OmniRoute sia acceso (in Termux) e che nel suo pannello, in Sicurezza → CORS, ci sia l'indirizzo di questa app; se il telefono chiede il permesso di accedere ai dispositivi della rete locale, tocca Consenti" : "il telefono non riesce a collegarsi (rete, oppure questo servizio non accetta chiamate dalle app nel browser)") : e.stato === 503 && id === "omniroute" ? "è acceso ma non ha IA collegate libere: aggiungine qualcuna nel suo pannello (Providers)" : e.stato === 408 ? "troppo lento, non ha risposto in tempo" : e.message)}.`); }
  }
  async function provaWeb() {
    const out = (A.esitoWeb && $("#ass-esito-" + A.esitoWeb)) || $("#ass-provaf"), scrivi = (h) => { if (out) out.innerHTML = h; };
    const vk = (c) => (($(c) || {}).value || "").replace(/\s+/g, "");
    [["#ass-tkey", K.tkey], ["#ass-jkey", K.jkey], ["#ass-xkey", K.xkey], ["#ass-fkey", K.fkey]].forEach(([c, k]) => { const v = vk(c); if (v) put(k, v); });
    if (!haCercaWeb()) { scrivi("Prima incolla la chiave Tavily, Exa, Firecrawl o Jina."); return; }
    const sk = get("ass_skip", {}); delete sk.tavily; delete sk.jina; delete sk.exa; delete sk.firecrawl; put("ass_skip", sk); delete cacheW[queryDa("detrazioni ristrutturazione 2026 Agenzia delle Entrate")];
    scrivi("⏳ Cerco «detrazioni ristrutturazione 2026»…");
    try { const r = await cercaWeb("detrazioni ristrutturazione 2026 Agenzia delle Entrate"); scrivi(r.length ? `✅ La ricerca web funziona: ${r.length} risultati${(A.webDa || []).length ? " (da " + esc(A.webDa.join(", ")) + ")" : ""}, per esempio <a href="${esc(r[0].url)}" target="_blank" rel="noopener">${esc(r[0].title)}</a>.` : "❌ Nessun risultato: controlla la chiave, oppure il telefono non riesce a collegarsi a questo servizio."); }
    catch (e) { scrivi("❌ " + esc(e.message)); }
  }
  async function provaGoogle() {
    const out = $("#ass-esito-google"), scrivi = (h) => { if (out) out.innerHTML = h; };
    const k = (($("#ass-key") || {}).value || "").replace(/\s+/g, "") || get(K.key, "");
    if (!k) { scrivi("Prima incolla la chiave Google."); return; }
    scrivi("⏳ Provo Google…");
    try { localStorage.removeItem(K.mod); const l = await modelli(k); scrivi(`✅ <b>Google Gemini</b> funziona: ${l.length} modelli disponibili. Resta l'ultima riserva e legge i documenti.`); }
    catch (e) { scrivi(`❌ Google: ${esc(e.message === "CHIAVE" ? "chiave non valida" : e.stato === 0 ? "il telefono non riesce a collegarsi" : e.message)}.`); }
  }
  // 🧪 Prova tutte: prova ogni IA una dopo l'altra e scrive il risultato nella sua scheda, poi un riepilogo in alto
  async function provaTutte() {
    // i risultati restano in memoria (A.esiti, A.ptRis): se lo Studio si ridisegna durante la prova non si perdono
    A.esiti = {}; const scr = (h) => { A.ptRis = h; const r = $("#ass-provatutte"); if (r) r.innerHTML = h; };
    const giro = [...(ponte() ? [["ponte", "Ponte", provaPonte]] : []), ["openrouter", "OpenRouter", () => { A.esitoOR = true; return provaOR(); }], ...EXTRA.map((x) => [x.id, x.nome, () => provaForn(x.id)]),
      ...(ponte() ? [["cloudflare", "Cloudflare", () => provaForn("cloudflare")]] : []), ["groq", "Groq", () => provaForn("groq")], ["zai", "Z.ai", () => provaForn("zai")], ["cohere", "Cohere", () => provaForn("cohere")],
      ["tavily", "Ricerca web", () => { A.esitoWeb = "tavily"; return provaWeb(); }], ["google", "Google", provaGoogle]];
    const ok = [], no = [], vuote = [], bloc = [];
    for (const [id, nome, f] of giro) {
      scr(`⏳ Provo ${esc(nome)}… (${ok.length + no.length + vuote.length + 1} di ${giro.length})`);
      const el0 = $("#ass-esito-" + id); if (el0) el0.scrollIntoView({ block: "center", behavior: "smooth" });
      try { await f(); } catch (e) {}
      const el = $("#ass-esito-" + id), t = ((el || {}).textContent || "").trim(); if (el) A.esiti[id] = el.innerHTML;
      // le emoji diventano icone nel testo, quindi si guarda il senso della frase e non il simbolo
      if (/funziona|risponde in \d/.test(t) && !/non funziona/.test(t)) ok.push(nome); else if (/^Prima (incolla|scrivi)/.test(t)) vuote.push(nome); else if (/non accetta chiamate|non riesce a collegarsi/.test(t)) bloc.push(nome); else no.push([nome, t.replace(/^\W*/, "").replace(new RegExp("^" + nome.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "[^:]*:\\s*", "i"), "").slice(0, 140) || "non risponde"]);
    }
    ["jina", "exa", "firecrawl"].forEach((w) => { A.esiti[w] = A.esiti.tavily || ""; const j = $("#ass-esito-" + w); if (j) j.innerHTML = A.esiti[w]; });
    scr(`<b>✅ Funzionano (${ok.length}):</b> ${esc(ok.join(", ") || "nessuna")}` +
      (bloc.length ? `<br><b>🚫 Bloccate dal sito (${bloc.length}):</b> ${esc(bloc.join(", "))}<br><small>Non è colpa delle tue chiavi: questi servizi non accettano richieste che partono da un'app nel browser (come la nostra) e da qui non si può cambiare. L'app le salta senza perdere tempo. ${!bloc.some((n) => /^(Kilo|NVIDIA|SambaNova|Z\.ai)/.test(n)) ? "" : ponte() ? "Il ponte è impostato ma non le fa passare: tocca 🧪 Prova nella scheda del ponte." : "Per sbloccare Kilo, NVIDIA, SambaNova e Z.ai crea il <b>🌉 Ponte</b> gratuito (scheda qui sotto, 10 minuti)."}</small>` : "") +
      (no.length ? `<br><b>❌ Non funzionano (${no.length}):</b><br>${no.map(([n, m]) => `• <b>${esc(n)}</b>: ${esc(m)}`).join("<br>")}<br><small>L'app le salta da sola e usa le altre.</small>` : "") +
      (vuote.length ? `<br><b>⚪ Senza chiave (${vuote.length}):</b> ${esc(vuote.join(", "))}` : ""));
    const r = $("#ass-provatutte"); if (r) r.scrollIntoView({ block: "start", behavior: "smooth" });
  }
  // 📝 v229 ESAME DELLE IA (idea ChatGPT: RAGAS/DeepEval, «prima di promuovere un modello, prove su domande note»):
  // 6 domande con risposta sicura, uguali per tutte; ogni IA prende un voto e il giro che impara (ass_voti) premia quelle che rispondono giusto.
  const ESAME = [
    ["Con quale titolo edilizio si fa, in Italia, una manutenzione straordinaria che non tocca le parti strutturali? Rispondi solo con la sigla.", (t) => /\bCILA\b/i.test(t)],
    ["Il Testo unico dell'edilizia è il DPR numero…? Rispondi solo con numero e anno.", (t) => /380/.test(t) && /2001/.test(t)],
    ["Una stanza misura 4 metri per 5,5 metri. Quanti metri quadri sono? Rispondi solo con il numero.", (t) => /(^|\D)22([.,]0+)?(\D|$)/.test(t)],
    ["Quale aliquota IVA agevolata si applica di solito alla manutenzione straordinaria di un'abitazione? Rispondi solo con il numero.", (t) => /(^|\D)10(\D|$)/.test(t)],
    ["Quanti giorni ha il Comune per controllare una SCIA edilizia e vietarne gli effetti? Rispondi solo con il numero.", (t) => /(^|\D)30(\D|$)/.test(t)],
    ["Rispondi SOLO con questo JSON, senza nessun altro testo: {\"ok\": true, \"numero\": 7}", (t) => { const j = jsonDa(t); return !!j && j.ok === true && +j.numero === 7; }],
  ];
  // 🎓 v281: una domanda per mestiere (risposta sicura e stabile nel tempo): l'esame dice anche quale IA è brava in fisco, sicurezza, diritto, lavoro e ambiente
  const ESAME_M = [
    ["fisco", "Quanto vale, in percentuale, la ritenuta d'acconto ordinaria sui compensi dei professionisti? Rispondi solo con il numero.", (t) => /(^|\D)20(\D|$)/.test(t)],
    ["sicurezza", "In un cantiere con più imprese come si chiama, con la sigla, il coordinatore per la sicurezza in fase di esecuzione? Rispondi solo con la sigla.", (t) => /\bCSE\b/i.test(t)],
    ["legale", "Quale legge italiana del 1990 regola il procedimento amministrativo e l'accesso agli atti? Rispondi solo con numero e anno.", (t) => /241/.test(t) && /1990/.test(t)],
    ["lavoro", "Con quale sigla di quattro lettere si indica il documento unico di regolarità contributiva delle imprese? Rispondi solo con la sigla.", (t) => /\bDURC\b/i.test(t)],
    ["ambiente", "Il Testo unico ambientale è il decreto legislativo numero…? Rispondi solo con numero e anno.", (t) => /152/.test(t) && /2006/.test(t)],
  ];
  const SETTORE_DI = { fisco: ["commercialista", "caf", "patrimonio", "mutui", "finanza", "bonus", "azienda", "broker", "valutatore"], sicurezza: ["sicurezza", "antincendio", "medico", "qualita"], legale: ["avvocato", "notaio", "privacy", "successione", "condominio", "perito"], lavoro: ["lavoro"], ambiente: ["ambiente", "geologo", "agronomo", "energia", "acustica", "agronomo", "archeologo"] };
  const settoreDi = (fid) => Object.keys(SETTORE_DI).find((k) => SETTORE_DI[k].includes(fid)) || "";
  async function esameIA() {
    if (A.esameIn) return; A.esameIn = true; // niente due esami insieme (costerebbero il doppio)
    try { await esameGiro(); } finally { A.esameIn = false; }
  }
  async function esameGiro() {
    const out = (h) => { A.esameRis = h; const r = $("#ass-esame"); if (r) r.innerHTML = h; };
    const cand = ["openrouter", ...(cfOn() ? ["cloudflare"] : []), ...EXTRA.filter(usaExtra).map((x) => x.id), ...(chiaviDi("gkey").length ? ["groq"] : []), ...(chiaviDi("zkey").length ? ["zai"] : []), ...(chiaviDi("ckey").length ? ["cohere"] : [])].filter((id, i, a) => a.indexOf(id) === i && (id !== "openrouter" || chiaviDi("okey").length));
    const telefono = !!(window.Locale && Locale.pronta && Locale.pronta()) && !A.attesa; // il motore del telefono fa una cosa alla volta
    if (!cand.length && !telefono) { out("Prima inserisci almeno una chiave."); return; }
    const E = get("ass_esami", {}), nomi = { openrouter: "OpenRouter", cloudflare: "Cloudflare", groq: "Groq", zai: "Z.ai", cohere: "Cohere", telefono: "IA sul telefono", ...Object.fromEntries(EXTRA.map((x) => [x.id, x.nome])) };
    const vuoto = { news: [], atti: [], bandi: [] }, sis = { parts: [{ text: "Sei un tecnico di uno studio italiano. Rispondi in modo brevissimo, esattamente come chiesto." }] };
    for (const id of [...cand, ...(telefono ? ["telefono"] : [])]) {
      let ok = 0, ms = 0, fatte = 0, err = ""; const sett = {};
      for (const [q, giusta, set] of [...ESAME, ...ESAME_M.map(([s, q2, g2]) => [q2, g2, s])]) {
        out(`⏳ Esame di ${esc(nomi[id] || id)}: domanda ${fatte + 1} di ${ESAME.length + ESAME_M.length}…`); const t0 = Date.now(); fatte++;
        try {
          const t = id === "telefono" ? await Locale.genera(q, sis.parts[0].text) : (await rispondiRiserve({ systemInstruction: sis, contents: [{ role: "user", parts: [{ text: q }] }] }, vuoto, null, { solo: id, nogara: true })).testo;
          const g = giusta(String(t || "").replace(/^[^\n]*_\n\n/, "")); if (set) sett[set] = g ? 1 : 0; ms += Date.now() - t0; if (g && !set) ok++; else if (!g && id !== "telefono") voto(id, false, Date.now() - t0);
        } catch (e) { err = e.stato === 429 ? "richieste finite" : e.message === "Nessuna risposta" ? "non disponibile ora" : String(e.message || e).slice(0, 60); if (fatte === 1 || e.stato === 429) break; }
      }
      E[id] = { ok, tot: ESAME.length, ms: fatte ? Math.round(ms / fatte) : 0, err: ok || fatte > 1 ? "" : err, d: Date.now(), s: sett }; put("ass_esami", E);
    }
    registraEsame(E); put("ass_esame_ultimo", Date.now());
    out(tabellaEsami());
  }
  function tabellaEsami() {
    const E = get("ass_esami", {}), nomi = { openrouter: "OpenRouter", cloudflare: "Cloudflare", groq: "Groq", zai: "Z.ai", cohere: "Cohere", telefono: "IA sul telefono", ...Object.fromEntries(EXTRA.map((x) => [x.id, x.nome])) };
    const L = Object.entries(E).sort((a, b) => b[1].ok - a[1].ok || a[1].ms - b[1].ms); if (!L.length) return "";
    return `<b>📝 Voti dell'ultimo esame</b> <small>(${new Date(Math.max(...L.map((x) => x[1].d))).toLocaleDateString("it-IT")})</small><br>` + L.map(([id, x]) => `• <b>${esc(nomi[id] || id)}</b>: ${x.err ? esc(x.err) : `${x.ok}/${x.tot} giuste${andamento(id)}, ${(x.ms / 1000).toFixed(1).replace(".", ",")} s a risposta${x.s && Object.keys(x.s).length ? " · mestieri: " + Object.entries(x.s).map(([k, v]) => (v ? "✓" : "✗") + k).join(" ") : ""}`}`).join("<br>") + `<br><small>Le IA con voti bassi passano in fondo al giro da sole. ▲▼ = rispetto all'esame prima (${storiaEsami().length} esami salvati).</small>`;
  }
  function schermataChiave() {
    const ha = (k) => (get(k, "") ? ' <small class="ass-ok">✅ salvata</small>' : ' <small class="ass-manca">❌ manca</small>');
    const fine = (k) => { const v = get(k, ""); return v ? "…" + v.slice(-4) : ""; };
    // una scheda per ogni IA: se la chiave manca c'è il campo per incollarla, se c'è già lo dice e offre «Sostituisci»
    const prova = (t) => t[0] === "g" ? "data-ass-provag" : t[0] === "or" ? "data-ass-orprova" : t[0] === "web" ? "data-ass-provaw" : `data-ass-provaf="${t[1]}"`;
    const scheda = ({ nome, k, id, d, link, ph, prv, libera, senzaCampo }) => {
      const c = k ? get(K[k], "") : "", attiva = !!c || libera;
      const stato = c ? '<b class="ass-ok">✅ Attiva</b>' : libera ? '<b class="ass-ok">✅ Attiva senza chiave</b>' : '<b class="ass-manca">❌ Manca la chiave</b>';
      const campo = senzaCampo ? `<div class="ass-kgia">🔓 <b>Non serve nessuna chiave</b>: è già pronta. Tocca 🧪 Prova per controllare che risponda.</div>` : c
        ? `<div class="ass-kgia">🔒 Chiave già inserita (finisce con <b>${esc(fine(K[k]))}</b>) <button class="mini" data-ass-kcambia="${k}">✏️ Sostituisci</button></div>
           <label class="ass-campo" id="ass-kbox-${k}" hidden><small>Incolla la nuova chiave: sostituirà quella vecchia quando tocchi Salva</small><input id="ass-${k}" type="password" placeholder="${esc(ph)}" autocomplete="off"></label>${PIU.includes(k) ? piuHtml(k) : ""}`
        : `<label class="ass-campo"><small>${libera ? "Chiave facoltativa: con la chiave hai più richieste" : "Incolla qui la chiave"}</small><input id="ass-${k}" type="password" placeholder="${esc(ph)}" autocomplete="off"></label>`;
      return `<div class="ass-kcard${attiva ? " on" : ""}${A.evid === id && Date.now() < (A.evidFino || 0) ? " gi-evid" : ""}"><div class="ass-khead"><b>${nome}</b>${stato}</div><small class="ass-nota">${d}</small>${campo}
        <div class="ass-vbtn">${link ? `<a class="mini ass-klink" href="${link}" target="_blank" rel="noopener">🔗 ${c ? "Apri il sito" : "Prendi la chiave gratis"}</a>` : ""}${prv ? `<button class="mini" ${prova(prv)}>🧪 Prova</button>` : ""}</div>
        <p class="ass-nota ass-kesito" id="ass-esito-${id}">${(A.esiti || {})[id] || ""}</p></div>`;
    };
    // 🔑🔑 chiavi in più dello stesso servizio: entrano da sole quando la prima finisce le richieste del giorno
    const piuHtml = (k) => { const L = piu(k); return L.map((x, i) => `<div class="ass-kgia">🔑 Chiave n. ${i + 2} (finisce con <b>${esc(x.slice(-4))}</b>) <button class="mini" data-ass-kpiux="${k}:${i}">🗑️ Togli</button></div>`).join("") + (L.length < 4 ? `<button class="mini ass-kpiu" data-ass-kpiu="${k}">➕ Aggiungi un'altra chiave</button><label class="ass-campo" id="ass-kpbox-${k}" hidden><small>Un'altra chiave dello stesso servizio: entra da sola quando la prima finisce le richieste del giorno (si salva con Salva)</small><input id="ass-piu-${k}" type="password" placeholder="Incolla l'altra chiave" autocomplete="off"></label>` : ""); };
    const exS = (x) => scheda({ nome: x.ic + " " + x.nome, k: x.k, id: x.id, d: x.d, link: x.k ? x.link : "", ph: "Incolla la chiave " + x.nome, prv: ["f", x.id], libera: x.libera && libere(), senzaCampo: !x.k });
    const gruppi = [
      ["① OpenRouter", "tanti modelli gratuiti, usata per prima", [scheda({ nome: "🟣 OpenRouter", k: "okey", id: "openrouter", d: "50 richieste gratis al giorno su tutti i modelli gratuiti (1000 dopo una ricarica di 10 $).", link: "https://openrouter.ai/keys", ph: "Inizia con sk-or-", prv: ["or"] })]],
      ["② OmniRoute dentro l'app", "le IA gratuite dell'elenco di OmniRoute, dal telefono, senza installare niente", EXTRA.map(exS)],
      ["③ Altre IA gratuite", "entrano quando le prime sono occupate", [
        scheda({ nome: "☁️ Cloudflare (nel tuo Worker)", id: "cloudflare", d: "GPT-OSS 120B, Gemma 4, GLM e Nemotron gratis dentro il tuo account Cloudflare: circa 100 risposte al giorno, vede anche le foto e trascrive le riunioni. Si accende nel pannello dell'ufficio (passo 4).", prv: ["f", "cloudflare"], senzaCampo: true, libera: cfOn() }),
        scheda({ nome: "🟠 Groq", k: "gkey", id: "groq", d: "Velocissima, circa 1000 richieste al giorno.", link: "https://console.groq.com/keys", ph: "Inizia con gsk_", prv: ["f", "groq"] }),
        scheda({ nome: "⚫ Z.ai (GLM)", k: "zkey", id: "zai", d: "GLM Flash gratuiti.", link: "https://z.ai/manage-apikey/apikey-list", ph: "Incolla la chiave Z.ai", prv: ["f", "zai"] }),
        scheda({ nome: "🟤 Cohere", k: "ckey", id: "cohere", d: "Command: circa 1000 richieste al mese (Trial key).", link: "https://dashboard.cohere.com/api-keys", ph: "Incolla la chiave Cohere", prv: ["f", "cohere"] })]],
      ["🌉 Ponte gratuito e 🏢 ufficio H24", "sblocca Kilo, NVIDIA e Z.ai e fa lavorare i tecnici anche col telefono spento", [`<div class="ass-kcard${ponte() ? " on" : ""}"><div class="ass-khead"><b>🌉 Ponte Cloudflare</b>${ponte() ? '<b class="ass-ok">✅ Impostato</b>' : '<b class="ass-manca">❌ Non ancora creato</b>'}</div>
        <small class="ass-nota">Gratis, senza carta (100.000 richieste al giorno). Si crea una volta sola dal telefono, in circa 10 minuti.</small>
        <details class="ass-kguida"${ponte() ? "" : " open"}><summary>Come si crea, passo passo</summary><ol class="ass-nota">
          <li>Tocca qui sotto <b>📋 Copia il codice del ponte</b>.</li>
          <li>Tocca <b>🔗 Apri Cloudflare</b> e registrati gratis con la tua email (non chiede la carta). Conferma l'email.</li>
          <li>Nel menu scegli <b>Compute (Workers)</b> → <b>Workers e Pages</b> → <b>Crea</b> (Create) → <b>Inizia con Hello World</b>. Come nome scrivi <b>ponte</b> e tocca <b>Deploy</b>.</li>
          <li>Tocca <b>Modifica codice</b> (Edit code), cancella tutto quello che c'è, tieni premuto e <b>Incolla</b>. Poi tocca <b>Deploy</b> (in alto a destra).</li>
          <li>Copia l'indirizzo che compare (finisce con <b>.workers.dev</b>), incollalo nel campo qui sotto e tocca <b>Salva</b>, poi <b>🧪 Prova</b>.</li></ol></details>
        <label class="ass-campo"><small>Indirizzo del ponte</small><input id="ass-ponte" type="url" inputmode="url" value="${esc(get("ass_ponte", ""))}" placeholder="ponte.tuonome.workers.dev" autocomplete="off"></label>
        <div class="ass-vbtn"><button class="mini" data-ass-copiaponte>📋 Copia il codice del ponte</button><a class="mini ass-klink" href="https://dash.cloudflare.com/sign-up/workers-and-pages" target="_blank" rel="noopener">🔗 Apri Cloudflare</a><button class="mini" data-ass-provaponte>🧪 Prova</button></div>
        <p class="ass-nota ass-kesito" id="ass-esito-ponte">${(A.esiti || {}).ponte || ""}</p></div>`, schedaUfficio()]],
      ["④ Ricerca web gratuita", "così anche le IA gratuite cercano e verificano le fonti", [
        scheda({ nome: "🌐 Tavily", k: "tkey", id: "tavily", d: "1000 ricerche web al mese.", link: "https://app.tavily.com/home", ph: "Inizia con tvly-", prv: ["web"] }),
        scheda({ nome: "🧭 Exa", k: "xkey", id: "exa", d: "Circa 1000 ricerche complete al mese, gratis senza carta: cerca insieme a Tavily e Firecrawl.", link: "https://dashboard.exa.ai/api-keys", ph: "Incolla la chiave Exa", prv: ["web"] }),
        scheda({ nome: "🔥 Firecrawl", k: "fkey", id: "firecrawl", d: "Circa 500 ricerche al mese, gratis senza carta: più fonti da confrontare.", link: "https://www.firecrawl.dev/app/api-keys", ph: "Inizia con fc-", prv: ["web"] }),
        scheda({ nome: "🔎 Jina", k: "jkey", id: "jina", d: "Ricerca web di riserva e lettura delle pagine ufficiali.", link: "https://jina.ai/api-dashboard/key-manager", ph: "Inizia con jina_", prv: ["web"] })]],
      ["⑤ Google Gemini, l'ultima riserva", "usata solo quando le altre non bastano, e per leggere i documenti allegati", [scheda({ nome: "🔵 Google Gemini", k: "key", id: "google", d: "Legge i documenti allegati e cerca sul web.", link: "https://aistudio.google.com/apikey", ph: "Inizia con AQ. o AIza", prv: ["g"] })]],
    ];
    const tutte = [get(K.okey, ""), ...EXTRA.map(usaExtra), get(K.gkey, ""), get(K.zkey, ""), get(K.ckey, ""), get(K.tkey, ""), get(K.xkey, ""), get(K.fkey, ""), get(K.jkey, ""), get(K.key, "")], on = tutte.filter(Boolean).length;
    return `<div class="ass-box"><h3>🔑 Chiavi delle IA</h3>
      <p class="ass-kriep"><b>${on} attive su ${tutte.length}</b> · Dove vedi ❌ tocca «Prendi la chiave gratis», copiala, incollala nel campo e tocca <b>Salva</b>. Sono tutte gratis e senza carta.</p>
      <div class="ass-vbtn"><button class="pop-btn" data-ass-provatutte>🧪 Prova tutte le IA</button><button class="pop-btn" data-ass-esame>📝 Esame delle IA</button><button class="pop-btn" data-ass-esame-auto>${get("ass_esame_auto", true) ? "Esame ogni settimana: sì" : "Esame ogni settimana: no"}</button></div>
      <p class="ass-nota ass-kesito ass-ptris" id="ass-provatutte">${A.ptRis || ""}</p>
      <p class="ass-nota ass-kesito" id="ass-esame">${A.esameRis || tabellaEsami()}</p>
      ${A.okChiavi ? `<p class="ass-okbox">${esc(A.okChiavi)}</p>` : ""}${A.errore ? `<p class="ass-err">${esc(A.errore)}</p>` : ""}
      ${gruppi.map(([t, sub, sc]) => `<div class="ass-kgruppo"><h4>${t}</h4><small class="ass-nota">${sub}</small>${sc.join("")}</div>`).join("")}
      <div class="ass-ksalva"><button class="pop-btn" data-ass-salva>Salva</button>${haIA() ? ' <button class="mini" data-ass-chiudimp>Chiudi</button>' : ""}</div>
      <details class="ass-vimp"><summary>⚙️ Impostazioni avanzate (di solito non servono)</summary>
      <label class="ass-campo"><small>Chi risponde per primo</small><select id="ass-ordine"><option value="riserve"${get("ass_ordine", "riserve") === "riserve" ? " selected" : ""}>Prima OpenRouter e OmniRoute, poi le altre gratuite, Google alla fine</option><option value="google"${get("ass_ordine", "riserve") === "google" ? " selected" : ""}>Prima Google, le riserve quando finisce</option></select></label>
      <label class="ass-campo"><small>OpenRouter: quale modello gratuito usare</small><select id="ass-omod">${opzioniOR()}</select></label>
      <div class="ass-vbtn"><button class="mini" data-ass-orprova>🧪 Prova questo modello</button><button class="mini" data-ass-oragg>🔄 Aggiorna l'elenco</button></div>
      <p class="ass-nota" id="ass-orinfo">In «Automatico» l'app prova fino a 8 modelli gratuiti per domanda e passa da sola al successivo se uno è occupato. I modelli 💰 a pagamento si usano solo se li scegli tu e ci sono crediti sul conto.</p>
      <div class="ass-check"><label><input type="checkbox" id="ass-libere"${libere() ? " checked" : ""}> Usa anche le IA gratuite che non chiedono chiave (Kilo)</label></div>
${`      <details class="ass-vimp${A.evid === "omniroute" && Date.now() < (A.evidFino || 0) ? " gi-evid" : ""}"><summary>🔀 OmniRoute: tante IA gratuite in una volta (prova per prima)</summary>
      <p class="ass-nota">OmniRoute è un programma gratuito che va <b>acceso</b> sul telefono (con l'app Termux) o su un PC di casa: si collegano lì gli account gratuiti (Groq, NVIDIA, Cloudflare, Kilo, GLM…) e lui sceglie ogni volta quello libero. Non regala richieste in più da solo: mette insieme quelle gratuite di tanti servizi. Se è spento l'app lo salta e passa alle altre, senza errori.</p>
      <ol class="ass-nota"><li>Installa <b>Termux</b> (da F-Droid) e scrivi: <code>pkg install nodejs git</code> poi <code>npx -y omniroute@latest</code></li><li>Nelle impostazioni Android togli a Termux l'ottimizzazione della batteria, così resta acceso.</li><li>Apri <b>localhost:20128</b> nel browser: collega gli account gratuiti (Providers), crea una chiave (API Keys) e in Sicurezza → CORS aggiungi <b>${esc(location.origin)}</b>.</li><li>Scrivi qui sotto indirizzo e chiave, poi tocca 🧪 Prova OmniRoute.</li></ol>
      <label class="ass-campo"><small>OmniRoute: indirizzo${omniURL() ? ' <small class="ass-ok">✅ impostato</small>' : ' <small class="ass-manca">❌ manca</small>'}</small><input id="ass-wurl" type="url" inputmode="url" value="${esc(get(K.wurl, ""))}" placeholder="localhost:20128" autocomplete="off"></label>
      <label class="ass-campo"><small>OmniRoute: chiave (dal suo pannello → API Keys)${ha(K.wkey)}</small><input id="ass-wkey" type="password" placeholder="${get(K.wkey, "") ? "Salvata (" + esc(fine(K.wkey)) + "): incolla qui solo per cambiarla" : "Incolla la chiave OmniRoute"}" autocomplete="off"></label>
      <label class="ass-campo"><small>OmniRoute: modello (lascia «auto» se non sai)</small><input id="ass-wmod" type="text" value="${esc(get(K.wmod, "") || "auto")}" autocomplete="off"></label>
      <div class="ass-vbtn"><button class="mini" data-ass-provaf="omniroute">🧪 Prova OmniRoute</button></div></details>`}
      <p class="ass-nota" id="ass-provaf"></p>
      ${riserve() ? '<button class="mini" data-ass-togliris>🗑️ Togli tutte le chiavi tranne Google</button>' : ""}</details>
      <p class="ass-nota">Le chiavi restano solo su questo telefono e non si rivedono per intero. Nei piani gratuiti le IA possono usare le domande per migliorarsi: non scrivere nomi, codici fiscali o dati personali dei clienti.</p></div>`;
  }
  // ---------- modelli guidati ----------
  const MOD = () => window.MODELLI || {};
  const numIt = (v) => { const x = parseFloat(String(v ?? "").replace(/\./g, (m, i, s) => (s.includes(",") ? "" : m)).replace(",", ".")); return isFinite(x) ? x : 0; };
  const euro = (x) => x.toLocaleString("it-IT", { style: "currency", currency: "EUR" });
  const n2 = (x) => x.toLocaleString("it-IT", { maximumFractionDigits: 2 });
  const datiMod = (p, mid) => ((p.moduli = p.moduli || {})[mid] = p.moduli[mid] || {});
  function valore(p, f, d) {
    if (d[f.k] !== undefined) return d[f.k];
    if (f.da === "imm.indirizzo") return (p.imm || {}).indirizzo || "";
    if (f.da === "imm.comune") return (p.imm || {}).comune || "";
    if (f.da === "cliente") return p.cliente || "";
    if (f.da === "tecnico") { const t = tecnico(); return [t.titolo, t.nome].filter(Boolean).join(" "); }
    if (f.da === "oggi") return new Date().toISOString().slice(0, 10);
    return f.v !== undefined ? f.v : f.tipo === "c" ? [] : f.tipo === "tab" ? [] : "";
  }
  const campiMod = (m) => (m.sez || []).flatMap((s) => s.f);
  function completezza(p, mid) {
    const m = MOD()[mid], d = (p.moduli || {})[mid] || {};
    if (!Object.keys(d).length) return "";
    if (m.computo) return ((d.voci || []).length ? `${d.voci.length} voci` : "");
    const F = campiMod(m), pieni = F.filter((f) => { const v = valore(p, f, d); return Array.isArray(v) ? v.length : String(v).trim(); }).length;
    return pieni ? `${Math.round((pieni / F.length) * 100)}%` : "";
  }
  function risolviMod(p, mid, chiave) {
    const m = MOD()[mid]; if (!m) return null;
    const d = (p.moduli || {})[mid] || {}, parti = chiave.split(".");
    const f = campiMod(m).find((x) => x.k === parti[0]); if (!f) return null;
    const v = valore(p, f, d);
    if (f.tipo === "rub") { const c = cliente(v); if (!c) return ["", f.l]; return [parti[1] === "nome" ? c.nome : intestazione(c), f.l]; }
    if (f.tipo === "tab") { const r = (v || [])[+parti[1] - 1] || {}; const col = (f.col || []).find((c) => c.k === parti[2]) || {}; return [r[parti[2]] || "", `${col.l || parti[2]} riga ${parti[1]}`]; }
    return [Array.isArray(v) ? v.join(", ") : v, f.l];
  }
  function datiPerIA(p, mid) {
    const m = MOD()[mid], d = datiMod(p, mid), L = [];
    for (const s of m.sez) {
      L.push(`\n## ${s.t}`);
      for (const f of s.f) {
        const v = valore(p, f, d);
        if (f.tipo === "rub") { const c = cliente(v); L.push(`- ${f.l}: ${c ? `{{MOD.${f.k}}} (intestazione completa) / {{MOD.${f.k}.nome}} (solo nome) — ${({ azienda: "impresa/società", ente: "ente/condominio" })[c.tipo] || "persona privata"}` : "(non compilato)"}`); }
        else if (f.tipo === "c") L.push(`- ${f.l}: ${(v || []).length ? v.join("; ") : "(nessuna selezione)"}`);
        else if (f.tipo === "tab") {
          const R = (v || []).filter((r) => Object.values(r).some((x) => String(x).trim()));
          L.push(`- ${f.l}: ${R.length ? "" : "(nessuna riga)"}`);
          R.forEach((r, i) => L.push(`  ${i + 1}. ` + f.col.map((c) => `${c.l}: ${c.p ? (r[c.k] ? `{{MOD.${f.k}.${i + 1}.${c.k}}}` : "(vuoto)") : r[c.k] || "(vuoto)"}`).join(" | ")));
        } else if (f.p) L.push(`- ${f.l}: ${String(v).trim() ? `{{MOD.${f.k}}}` : "(non compilato: lascia [segnaposto])"}`);
        else L.push(`- ${f.l}: ${String(v).trim() || "(non compilato)"}`);
      }
    }
    return L.join("\n");
  }
  function campoMod(p, f, d) {
    const G = (window.GUIDE || {})[A.modulo] || {}, hint = (G.c || {})[f.k];
    const v = valore(p, f, d), lab = `<small>${esc(f.l)}${f.p ? " 🔒" : ""}${hint ? ` <span class="ass-q" data-ass-q role="button" aria-label="Spiegazione">?</span>` : ""}</small>${hint ? `<small class="ass-hint" hidden>💡 ${esc(hint)}</small>` : ""}`;
    if (f.tipo === "rub") return `<label class="ass-campo">${lab}<select data-mf="${f.k}"><option value="">—</option>${CL.slice().sort((a, b) => a.nome.localeCompare(b.nome)).map((c) => `<option value="${c.id}"${c.id === v ? " selected" : ""}>${esc(c.nome)}</option>`).join("")}</select></label>`;
    if (f.tipo === "a") return `<label class="ass-campo">${lab}<textarea data-mf="${f.k}" rows="3">${esc(v)}</textarea></label>`;
    if (f.tipo === "s") return `<label class="ass-campo">${lab}<select data-mf="${f.k}"><option value="">—</option>${f.o.map((o) => `<option${o === v ? " selected" : ""}>${esc(o)}</option>`).join("")}</select></label>`;
    if (f.tipo === "c") return `<div class="ass-campo">${lab}<div class="ass-check">${f.o.map((o) => `<label><input type="checkbox" data-mc="${f.k}" value="${esc(o)}"${(v || []).includes(o) ? " checked" : ""}> ${esc(o)}</label>`).join("")}</div></div>`;
    if (f.tipo === "tab") return `<div class="ass-campo">${lab}${(v || []).map((r, i) => `<div class="ass-riga"><div class="ass-riga-top"><b>${i + 1}</b><button class="mini" data-mtdel="${f.k}:${i}">✕</button></div>${f.col.map((c) => `<label class="ass-campo"><small>${esc(c.l)}${c.p ? " 🔒" : ""}</small><input data-mt="${f.k}" data-r="${i}" data-c="${c.k}" value="${esc(r[c.k] || "")}"></label>`).join("")}</div>`).join("")}<button class="mini" data-mtadd="${f.k}">＋ Aggiungi riga</button>${f.k === "crono" ? gantt(v) : ""}</div>`;
    return `<label class="ass-campo">${lab}<input data-mf="${f.k}" type="${f.tipo === "d" ? "date" : "text"}"${f.tipo === "n" ? ' inputmode="decimal"' : ""} value="${esc(v)}"></label>`;
  }
  function gantt(R) {
    const F = (R || []).map((r) => ({ n: r.fase || "", s: Math.max(1, numIt(r.inizio) || 1), d: Math.max(1, numIt(r.durata) || 0) })).filter((r) => r.n && r.d);
    if (!F.length) return "";
    const fine = Math.max(...F.map((r) => (r.s - 1) * 7 + r.d)), W = 300, sc = W / fine;
    return `<div class="ass-gantt"><small>Cronoprogramma (settimane d'inizio e giorni di durata) · totale circa ${Math.ceil(fine)} giorni</small>${F.map((r) => `<div class="ass-gr"><span>${esc(r.n.slice(0, 26))}</span><svg viewBox="0 0 ${W} 14" preserveAspectRatio="none"><rect x="${((r.s - 1) * 7 * sc).toFixed(1)}" y="2" width="${Math.max(2, r.d * sc).toFixed(1)}" height="10" rx="3" fill="var(--accent)"/></svg></div>`).join("")}</div>`;
  }
  function guida(mid, f, aperta) {
    const G = (window.GUIDE || {})[mid]; if (!G) return "";
    const CN = (((window.CALCOLI || {}).CALC) || []), lega = (x) => esc(x).replace(/«([^»]{4,90})»/g, (z, nome) => { const c = CN.find((k) => normQ(k.nome).startsWith(normQ(nome).slice(0, 18))); if (c) return `<a class="ass-lnk" data-ass-pcalc="${c.id}">🧮 ${nome}</a>`; const mm = Object.entries(MOD()).find(([k, v]) => normQ(v.nome).startsWith(normQ(nome).slice(0, 18))); return mm ? `<a class="ass-lnk" data-ass-mod="${mm[0]}">📄 ${nome}</a>` : z; });
    const lista = (L) => `<ol>${L.map((x) => `<li>${lega(x)}</li>`).join("")}</ol>`;
    return `<details class="ass-guida"${aperta ? " open" : ""}><summary>📘 Come si fa</summary>
      <p><b>Quando serve.</b> ${esc(G.q)}</p><p><b>Chi lo fa e dove va.</b> ${esc(G.chi)}</p>
      <b>📎 Cosa ti serve prima</b><ul>${G.doc.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
      <b>👣 Passaggi</b>${lista(G.passi)}
      ${G.att && G.att.length ? `<b>⚠️ Attenzione</b><ul>${G.att.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}
      <small class="ass-nota">Tocca <b>?</b> accanto ai campi per sapere cosa scrivere.</small>
      <button class="pop-btn" data-ass-guida="${mid}">🤖 Come procedo nel mio caso? (${esc(f.nome)})</button></details>`;
  }
  function renderModulo(f, p, mid) {
    const m = MOD()[mid]; if (!m) { A.modulo = null; return renderPratica(f, p); }
    if (m.computo) return renderComputo(p);
    const d = datiMod(p, mid);
    return `<div class="ass-ph"><button class="mini" data-ass-modx>← Pratica</button><b>${m.ic} ${esc(m.nome)}</b></div>
      ${m.norma ? `<p class="ass-nota">Riferimento: ${esc(m.norma)} · compilato ${completezza(p, mid) || "0%"}</p>` : ""}
      ${guida(mid, f, !completezza(p, mid) || completezza(p, mid) === "0%")}
      ${A.attesa ? "" : `<button class="pop-btn ass-intervista" data-ass-intervista="${mid}">🎙️ Compilalo a voce: ti faccio le domande io</button>`}
      ${m.sez.map((s, i) => `<details class="ass-sez"${i === (A.secAperta ?? 0) ? " open" : ""} data-msez="${i}"><summary>${i + 1}. ${esc(s.t)}</summary><div class="ass-griglia">${s.f.map((x) => campoMod(p, x, d)).join("")}</div></details>`).join("")}
      ${A.attesa ? `<div class="ass-a ass-load">⏳ ${esc(A.passo || "Preparo il documento…")} <button class="mini" data-ass-stop>Annulla</button></div>` : `<button class="pop-btn ass-genera" data-ass-genera="${mid}">📄 Genera il documento completo</button>`}
      ${A.errore ? `<p class="ass-err">${esc(A.errore)}</p>` : ""}
      <p class="ass-nota">Si salva da solo mentre scrivi. I campi con 🔒 restano sul telefono: l'IA vede solo segnaposto e il documento esce già compilato. Il documento comparirà nella conversazione della pratica, scaricabile in Word.</p>`;
  }
  function salvaCampoMod(el) {
    const p = pratica(A.aperta); if (!p || !A.modulo) return;
    const d = datiMod(p, A.modulo), m = MOD()[A.modulo];
    if (el.dataset.mf) d[el.dataset.mf] = el.value;
    else if (el.dataset.mc) d[el.dataset.mc] = [...document.querySelectorAll(`[data-mc="${el.dataset.mc}"]:checked`)].map((x) => x.value);
    else if (el.dataset.mt) { const f = campiMod(m).find((x) => x.k === el.dataset.mt); const T = (d[el.dataset.mt] = d[el.dataset.mt] || valore(p, f, {}).slice()); (T[+el.dataset.r] = T[+el.dataset.r] || {})[el.dataset.c] = el.value; }
    p.agg = Date.now(); salvaListaPresto();
  }
  let tSalva = 0; const salvaListaPresto = () => { clearTimeout(tSalva); tSalva = setTimeout(salvaLista, 400); };

  // ---------- computo metrico ----------
  const UM = ["m", "m²", "m³", "kg", "t", "cad", "a corpo", "ore", "l", "%"];
  const datiComputo = (p) => { const d = datiMod(p, "computo"); d.voci = d.voci || []; d.iva = d.iva ?? "10"; d.sicT = d.sicT || "%"; d.sicV = d.sicV ?? ""; return d; };
  function quantita(v) { const fatt = [v.n, v.l, v.b, v.h].filter((x) => String(x ?? "").trim() !== "").map(numIt); return fatt.length ? fatt.reduce((a, b) => a * b, 1) : numIt(v.q); }
  function totaliComputo(d) {
    const caps = {}; let lav = 0;
    d.voci.forEach((v) => { const imp = quantita(v) * numIt(v.pu); lav += imp; const c = v.cap || "Senza capitolo"; caps[c] = (caps[c] || 0) + imp; });
    const sic = d.sicT === "%" ? (lav * numIt(d.sicV)) / 100 : numIt(d.sicV);
    const imp = lav + sic, iva = (imp * numIt(d.iva)) / 100;
    const mo = d.voci.reduce((t, v) => t + (quantita(v) * numIt(v.pu) * numIt(v.mo)) / 100, 0);
    const q = d.qe || {}, pc = (k, def) => numIt(q[k] ?? def);
    const impr = (imp * pc("impr", 5)) / 100, tec = (imp * pc("tec", 10)) / 100, cassa = (tec * pc("cassa", 4)) / 100, ivaTec = ((tec + cassa) * pc("ivatec", 22)) / 100, altre = numIt(q.altre);
    const B = impr + tec + cassa + iva + ivaTec + altre;
    return { caps, lav, sic, imp, iva, tot: imp + iva, mo, moPerc: lav ? (mo / lav) * 100 : 0, qe: { impr, tec, cassa, ivaTec, altre, B, tot: imp + B } };
  }
  // ---------- schede del computo: analisi prezzi, offerte, contabilità ----------
  const SCHEDE_C = [["computo", "🧮 Computo"], ["analisi", "🔬 Analisi prezzi"], ["offerte", "⚖️ Offerte"], ["sal", "📈 Contabilità SAL"]];
  const tabsComputo = () => `<div class="ass-filt ass-ctabs">${SCHEDE_C.map(([k, l]) => `<button class="chip${(A.ctab || "computo") === k ? " on" : ""}" data-ctab="${k}">${l}</button>`).join("")}</div>`;
  const testaComputo = (t) => `<div class="ass-ph"><button class="mini" data-ass-modx>← Pratica</button><b>${t}</b></div>${tabsComputo()}`;
  const TIPI_AN = [["mo", "Manodopera"], ["mat", "Materiali"], ["noli", "Noli"], ["tr", "Trasporti"]];
  function calcAnalisi(v) {
    const R = v.an || [], sg = numIt(v.sg ?? 15), ut = numIt(v.ut ?? 10), rif = numIt(v.rif) || 1;
    const per = {}; let tot = 0; R.forEach((r) => { const x = numIt(r.q) * numIt(r.pu); tot += x; per[r.t || "mat"] = (per[r.t || "mat"] || 0) + x; });
    const conSg = tot * (1 + sg / 100), conUt = conSg * (1 + ut / 100), prezzo = conUt / rif;
    return { tot, per, conSg, conUt, prezzo, moPerc: conUt ? ((per.mo || 0) / conUt) * 100 : 0 };
  }
  function renderAnalisi(p) {
    const d = datiComputo(p);
    if (!d.voci.length) return testaComputo("🔬 Analisi prezzi") + `<div class="ass-vuoto"><p>Aggiungi prima le voci nel computo.</p></div>`;
    const i = Math.min(A.anVoce || 0, d.voci.length - 1), v = d.voci[i], c = calcAnalisi(v);
    return testaComputo("🔬 Analisi prezzi") + `<label class="ass-campo"><small>Voce da analizzare</small><select data-anvoce>${d.voci.map((x, k) => `<option value="${k}"${k === i ? " selected" : ""}>${k + 1}. ${esc((x.descr || "voce senza descrizione").slice(0, 60))}</option>`).join("")}</select></label>
      <p class="ass-nota">Analisi per <input class="ass-mini-in" inputmode="decimal" data-ca="rif" value="${esc(v.rif ?? "1")}"> ${esc(v.um || "")} · prezzo attuale nel computo: ${euro(numIt(v.pu))}</p>
      ${(v.an || []).map((r, k) => `<div class="ass-riga"><div class="ass-riga-top"><select data-car="${k}:t">${TIPI_AN.map(([t, l]) => `<option value="${t}"${(r.t || "mat") === t ? " selected" : ""}>${l}</option>`).join("")}</select><span>${euro(numIt(r.q) * numIt(r.pu))}</span><button class="mini" data-cardel="${k}">✕</button></div>
        <div class="ass-griglia"><label class="ass-campo"><small>Descrizione (es. operaio specializzato, cemento 325)</small><input data-car="${k}:d" value="${esc(r.d || "")}"></label>
        <label class="ass-campo corto"><small>U.M.</small><input data-car="${k}:um" value="${esc(r.um || "")}"></label><label class="ass-campo corto"><small>Quantità</small><input inputmode="decimal" data-car="${k}:q" value="${esc(r.q ?? "")}"></label><label class="ass-campo corto"><small>Prezzo €</small><input inputmode="decimal" data-car="${k}:pu" value="${esc(r.pu ?? "")}"></label></div></div>`).join("")}
      <div class="ass-az"><button class="mini" data-caadd>＋ Elemento</button>${A.attesa ? `<span class="ass-load">⏳ ${esc(A.passo || "")}</span>` : `<button class="mini" data-ass-anai>✨ Proponi analisi con l'IA</button>`}</div>
      ${A.errore ? `<p class="ass-err">${esc(A.errore)}</p>` : ""}
      <div class="ass-scheda ass-tot">${TIPI_AN.map(([t, l]) => `<div><span>${l}</span><span>${euro(c.per[t] || 0)}</span></div>`).join("")}
        <div><span>Totale costi</span><b>${euro(c.tot)}</b></div>
        <div><span>Spese generali <input class="ass-mini-in" inputmode="decimal" data-ca="sg" value="${esc(v.sg ?? "15")}"> %</span><span>${euro(c.conSg - c.tot)}</span></div>
        <div><span>Utile d'impresa <input class="ass-mini-in" inputmode="decimal" data-ca="ut" value="${esc(v.ut ?? "10")}"> %</span><span>${euro(c.conUt - c.conSg)}</span></div>
        <div class="ass-totale"><span>Prezzo per ${esc(v.um || "unità")}</span><b>${euro(c.prezzo)}</b></div><small class="ass-nota">Incidenza manodopera ${n2(c.moPerc)}%</small></div>
      <button class="pop-btn ass-genera" data-caapplica>Usa questo prezzo nel computo</button>`;
  }
  // offerte
  const prezzoOff = (o, v, i) => (o.modo === "voci" ? numIt((o.prezzi || {})[i]) : numIt(v.pu) * (1 - numIt(o.ribasso) / 100));
  function totOfferta(d, o) { return d.voci.reduce((t, v, i) => t + quantita(v) * prezzoOff(o, v, i), 0); }
  function renderOfferte(p) {
    const d = datiComputo(p); d.offerte = d.offerte || [];
    const base = totaliComputo(d).lav;
    if (!d.voci.length) return testaComputo("⚖️ Offerte") + `<div class="ass-vuoto"><p>Aggiungi prima le voci nel computo: è la base su cui confrontare le offerte.</p></div>`;
    const cl = (o) => (cliente(o.imp) || {}).nome || o.nome || "Impresa senza nome";
    const classifica = d.offerte.map((o, k) => [k, totOfferta(d, o)]).filter((x) => x[1] > 0).sort((a, b) => a[1] - b[1]);
    return testaComputo("⚖️ Quadro comparativo offerte") + `<p class="ass-nota">Importo a base (computo, senza sicurezza): <b>${euro(base)}</b></p>
      ${d.offerte.map((o, k) => { const t = totOfferta(d, o), rib = base ? (1 - t / base) * 100 : 0; return `<div class="ass-riga${d.agg === k ? " ass-agg" : ""}"><div class="ass-riga-top"><b>${k + 1}. ${esc(cl(o))}${d.agg === k ? " ✓ aggiudicata" : ""}</b><button class="mini" data-codel="${k}">✕</button></div>
        <div class="ass-griglia"><label class="ass-campo"><small>Impresa (rubrica)</small><select data-co="${k}:imp"><option value="">— scrivi il nome sotto —</option>${CL.filter((c) => c.tipo === "azienda" || o.imp === c.id).map((c) => `<option value="${c.id}"${c.id === o.imp ? " selected" : ""}>${esc(c.nome)}</option>`).join("")}</select></label>
        ${o.imp ? "" : `<label class="ass-campo"><small>Nome impresa</small><input data-co="${k}:nome" value="${esc(o.nome || "")}"></label>`}
        <label class="ass-campo corto"><small>Offerta come</small><select data-co="${k}:modo"><option value="rib"${o.modo !== "voci" ? " selected" : ""}>Ribasso unico %</option><option value="voci"${o.modo === "voci" ? " selected" : ""}>Prezzi per voce</option></select></label>
        ${o.modo === "voci" ? d.voci.map((v, i) => `<label class="ass-campo"><small>${i + 1}. ${esc((v.descr || "").slice(0, 50))} (${esc(v.um || "")}, base ${n2(numIt(v.pu))})</small><input inputmode="decimal" data-cop="${k}:${i}" value="${esc((o.prezzi || {})[i] ?? "")}"></label>`).join("") : `<label class="ass-campo corto"><small>Ribasso %</small><input inputmode="decimal" data-co="${k}:ribasso" value="${esc(o.ribasso ?? "")}"></label>`}</div>
        <div class="ass-riga-top"><span>Totale offerto: <b>${euro(t)}</b> · ribasso ${n2(rib)}%</span><button class="mini" data-coagg="${k}">${d.agg === k ? "Annulla" : "Aggiudica"}</button></div></div>`; }).join("")}
      <button class="mini" data-coadd>＋ Aggiungi offerta</button>
      ${classifica.length > 1 ? `<div class="ass-scheda ass-tot"><b>🏆 Classifica</b>${classifica.map(([k, t], n) => `<div><span>${n + 1}. ${esc(cl(d.offerte[k]))}</span><span>${euro(t)}</span></div>`).join("")}<small class="ass-nota">Differenza tra prima e seconda: ${euro(classifica[1][1] - classifica[0][1])}</small></div>` : ""}
      ${d.offerte.length ? `<div class="ass-az"><button class="mini" data-cexp="qc">⬇️ Quadro comparativo (Word)</button></div>` : ""}`;
  }
  // contabilità SAL
  const prezzoContratto = (d, v, i) => (d.agg !== undefined && d.offerte && d.offerte[d.agg] ? prezzoOff(d.offerte[d.agg], v, i) : numIt(v.pu));
  function calcSal(d, k) {
    const s = d.sal[k], T = totaliComputo(d);
    const contr = d.voci.reduce((t, v, i) => t + quantita(v) * prezzoContratto(d, v, i), 0);
    const esec = d.voci.reduce((t, v, i) => t + numIt((s.q || {})[i]) * prezzoContratto(d, v, i), 0);
    const av = contr ? esec / contr : 0, sic = T.sic * av, lordo = esec + sic, rit = (lordo * numIt(d.ritenuta ?? 0)) / 100;
    const prec = d.sal.slice(0, k).reduce((t, x, j) => t + calcSalNetto(d, j), 0);
    const netto = lordo - rit, cert = netto - prec, iva = (cert * numIt(d.iva)) / 100;
    return { contr, esec, av, sic, lordo, rit, prec, cert, iva, tot: cert + iva };
  }
  function calcSalNetto(d, k) { const c = calcSal(d, k); return c.lordo - c.rit; }
  function renderSal(p) {
    const d = datiComputo(p); d.sal = d.sal || [];
    if (!d.voci.length) return testaComputo("📈 Contabilità lavori") + `<div class="ass-vuoto"><p>Aggiungi prima le voci nel computo.</p></div>`;
    const k = Math.min(A.salN ?? d.sal.length - 1, d.sal.length - 1), s = d.sal[k];
    let h = testaComputo("📈 Contabilità lavori (SAL)") + `<p class="ass-nota">Prezzi: ${d.agg !== undefined && d.offerte && d.offerte[d.agg] ? "dell'offerta aggiudicata" : "del computo (nessuna offerta aggiudicata)"} · Ritenuta a garanzia <input class="ass-mini-in" inputmode="decimal" data-cs="ritenuta" value="${esc(d.ritenuta ?? "0")}"> %</p>
      <div class="ass-filt">${d.sal.map((x, j) => `<button class="chip${j === k ? " on" : ""}" data-saln="${j}">SAL ${j + 1}</button>`).join("")}<button class="chip" data-saladd>＋ Nuovo SAL</button></div>`;
    if (!s) return h + `<div class="ass-vuoto"><p>Nessuno stato di avanzamento. Tocca <b>＋ Nuovo SAL</b> e inserisci le quantità eseguite fino a quella data.</p></div>`;
    const c = calcSal(d, k);
    h += `<label class="ass-campo corto"><small>Data del SAL ${k + 1}</small><input type="date" data-sal="${k}:data" value="${esc(s.data || "")}"></label>
      <p class="ass-nota">Inserisci le quantità eseguite <b>dall'inizio dei lavori</b> (cumulative).</p>
      ${d.voci.map((v, i) => { const qt = quantita(v), qe = numIt((s.q || {})[i]); return `<div class="ass-riga"><div class="ass-riga-top"><span>${i + 1}. ${esc((v.descr || "").slice(0, 60))}</span><small>${qt ? Math.round((qe / qt) * 100) : 0}%</small></div>
        <div class="ass-griglia"><label class="ass-campo corto"><small>Eseguito (${esc(v.um || "")}) su ${n2(qt)}</small><input inputmode="decimal" data-salq="${k}:${i}" value="${esc((s.q || {})[i] ?? "")}"></label><button class="mini" data-salall="${k}:${i}">100%</button></div></div>`; }).join("")}
      <div class="ass-scheda ass-tot"><div><span>Lavori eseguiti</span><span>${euro(c.esec)}</span></div><div><span>Sicurezza (quota ${n2(c.av * 100)}%)</span><span>${euro(c.sic)}</span></div>
        <div><span>Totale a oggi</span><b>${euro(c.lordo)}</b></div><div><span>Ritenuta a garanzia</span><span>- ${euro(c.rit)}</span></div><div><span>Certificati precedenti</span><span>- ${euro(c.prec)}</span></div>
        <div><span>Importo del certificato</span><b>${euro(c.cert)}</b></div><div><span>IVA ${esc(d.iva)}%</span><span>${euro(c.iva)}</span></div><div class="ass-totale"><span>DA PAGARE</span><b>${euro(c.tot)}</b></div></div>
      <div class="ass-az"><button class="mini" data-cexp="sal">⬇️ Libretto, SAL e certificato (Word)</button><button class="mini" data-saldel="${k}">🗑️ Elimina SAL ${k + 1}</button></div>`;
    return h;
  }
  function htmlQuadroComparativo(p) {
    const d = datiComputo(p), O = d.offerte || [], cl = (o) => esc((cliente(o.imp) || {}).nome || o.nome || "Impresa");
    const tot = O.map((o) => totOfferta(d, o)), base = totaliComputo(d).lav, min = Math.min(...tot.filter((x) => x > 0));
    return `<h2>QUADRO COMPARATIVO DELLE OFFERTE</h2><table border="1" cellspacing="0" cellpadding="4" style="border-collapse:collapse;width:100%;font-size:9pt"><tr style="background:#ddd"><th>N.</th><th>Descrizione</th><th>U.M.</th><th>Q.tà</th><th>Base €</th>${O.map((o) => `<th>${cl(o)} €</th>`).join("")}</tr>
      ${d.voci.map((v, i) => `<tr><td>${i + 1}</td><td>${esc(v.descr || "")}</td><td>${esc(v.um || "")}</td><td style="text-align:right">${n2(quantita(v))}</td><td style="text-align:right">${n2(numIt(v.pu))}</td>${O.map((o) => `<td style="text-align:right">${n2(prezzoOff(o, v, i))}</td>`).join("")}</tr>`).join("")}
      <tr style="font-weight:bold"><td colspan="4" style="text-align:right">TOTALE</td><td style="text-align:right">${n2(base)}</td>${tot.map((t) => `<td style="text-align:right${t === min ? ";background:#d8f5d8" : ""}">${n2(t)}</td>`).join("")}</tr>
      <tr><td colspan="4" style="text-align:right">Ribasso</td><td></td>${tot.map((t) => `<td style="text-align:right">${n2(base ? (1 - t / base) * 100 : 0)}%</td>`).join("")}</tr></table>${d.agg !== undefined && O[d.agg] ? `<p>Offerta aggiudicata: <b>${cl(O[d.agg])}</b>.</p>` : ""}`;
  }
  function htmlSal(p) {
    const d = datiComputo(p), k = Math.min(A.salN ?? d.sal.length - 1, d.sal.length - 1), s = d.sal[k], c = calcSal(d, k), dt = s.data ? new Date(s.data).toLocaleDateString("it-IT") : "";
    const r = (l, x, b) => `<tr><td${b ? ' style="font-weight:bold"' : ""}>${l}</td><td style="text-align:right${b ? ";font-weight:bold" : ""}">${n2(x)}</td></tr>`;
    return `<h2>LIBRETTO DELLE MISURE – SAL N. ${k + 1}${dt ? " al " + dt : ""}</h2><table border="1" cellspacing="0" cellpadding="4" style="border-collapse:collapse;width:100%;font-size:9pt"><tr style="background:#ddd"><th>N.</th><th>Descrizione</th><th>U.M.</th><th>Q.tà contratto</th><th>Q.tà eseguita</th><th>Prezzo €</th><th>Importo €</th></tr>
      ${d.voci.map((v, i) => { const q = numIt((s.q || {})[i]); return `<tr><td>${i + 1}</td><td>${esc(v.descr || "")}</td><td>${esc(v.um || "")}</td><td style="text-align:right">${n2(quantita(v))}</td><td style="text-align:right">${n2(q)}</td><td style="text-align:right">${n2(prezzoContratto(d, v, i))}</td><td style="text-align:right">${n2(q * prezzoContratto(d, v, i))}</td></tr>`; }).join("")}</table>
      <h2>STATO DI AVANZAMENTO LAVORI N. ${k + 1}</h2><table border="1" cellspacing="0" cellpadding="4" style="border-collapse:collapse;font-size:10pt">${r("Lavori eseguiti a tutto il " + (dt || "…"), c.esec)}${r(`Oneri della sicurezza (quota ${n2(c.av * 100)}%)`, c.sic)}${r("Totale lavori a oggi", c.lordo, 1)}${r(`Ritenuta a garanzia (${d.ritenuta || 0}%)`, -c.rit)}${r("Certificati precedenti", -c.prec)}${r("Importo del presente certificato", c.cert, 1)}${r(`IVA ${d.iva}%`, c.iva)}${r("TOTALE DA PAGARE", c.tot, 1)}</table>
      <h2>CERTIFICATO DI PAGAMENTO N. ${k + 1}</h2><p>Il sottoscritto direttore dei lavori certifica che, in base allo stato di avanzamento n. ${k + 1}${dt ? " del " + dt : ""}, all'impresa può essere corrisposta la somma di <b>€ ${n2(c.cert)}</b> oltre IVA (${d.iva}%), per un totale di <b>€ ${n2(c.tot)}</b>.</p>`;
  }
  async function proponiAnalisi() {
    const p = pratica(A.aperta); if (!p || A.attesa) return;
    const d = datiComputo(p), i = Math.min(A.anVoce || 0, d.voci.length - 1), v = d.voci[i];
    A.errore = ""; A.attesa = true; A.annullato = false; A.inPratica = p.id; aggiorna();
    try {
      const r = await rispondi(`Voce: ${v.descr} (unità di misura ${v.um})${(p.imm || {}).comune ? "\nComune: " + p.imm.comune : ""}`, { istr: `Prepara l'ANALISI DEL PREZZO per 1 ${v.um || "unità"} di questa lavorazione. Rispondi SOLO con un array JSON valido, senza testo e senza \`\`\`, con oggetti {"t": "mo" per manodopera | "mat" materiali | "noli" | "tr" trasporti, "d": descrizione (es. "Operaio specializzato", "Cemento 32.5R"), "um": unità (ore, kg, m³…), "q": quantità per 1 ${v.um || "unità"}, "pu": costo unitario indicativo in euro coerente con i costi della manodopera edile e i prezzi di mercato in Campania}.`, cerca: v.descr });
      const R = JSON.parse(r.testo.slice(r.testo.indexOf("["), r.testo.lastIndexOf("]") + 1)).filter((x) => x && x.d);
      if (!R.length) throw new Error("Nessun elemento proposto");
      v.an = R.map((x) => ({ t: ["mo", "mat", "noli", "tr"].includes(x.t) ? x.t : "mat", d: String(x.d), um: x.um || "", q: String(x.q ?? "").replace(".", ","), pu: String(x.pu ?? "").replace(".", ",") }));
      v.rif = "1"; p.agg = Date.now(); salvaLista();
    } catch (e) { A.errore = e.message === "ANNULLATO" ? "" : e instanceof SyntaxError ? "L'IA non ha restituito un'analisi leggibile: riprova." : e.stato === 429 ? "Limite gratuito raggiunto: riprova più tardi." : "Errore: " + e.message; }
    A.attesa = false; A.inPratica = null; aggiorna();
  }
  function renderComputo(p) {
    if (A.ctab === "analisi") return renderAnalisi(p);
    if (A.ctab === "offerte") return renderOfferte(p);
    if (A.ctab === "sal") return renderSal(p);
    const d = datiComputo(p), T = totaliComputo(d);
    return testaComputo("🧮 Computo metrico estimativo") + `
      <div class="ass-nuova"><label class="ass-campo"><small>Descrivi i lavori (per farti proporre le voci dall'IA)</small><textarea data-cs="descr" rows="3" placeholder="es. rifacimento bagno 6 m²: demolizione pavimento e rivestimenti, nuovi impianti, posa gres, sanitari">${esc(d.descr || "")}</textarea></label>
      ${A.attesa ? `<div class="ass-load">⏳ ${esc(A.passo || "Preparo le voci…")} <button class="mini" data-ass-stop>Annulla</button></div>` : `<button class="pop-btn" data-ass-proponi>✨ Proponi le voci con l'IA</button>`}</div>
      ${A.errore ? `<p class="ass-err">${esc(A.errore)}</p>` : ""}
      ${d.voci.map((v, i) => { const q = quantita(v), imp = q * numIt(v.pu); return `<div class="ass-riga ass-voce"><div class="ass-riga-top"><b>${i + 1}${v.cap ? " · " + esc(v.cap) : ""}</b><span data-imp="${i}">${euro(imp)}</span><button class="mini" data-ass-pzcerca="${i}" title="Cerca nel prezzario ufficiale">🔎 Prezzario</button><button class="mini" data-cdel="${i}">✕</button></div>${risultatiPrezzario(i)}
        <div class="ass-griglia">
        <label class="ass-campo corto"><small>Capitolo</small><input data-cv="${i}:cap" value="${esc(v.cap || "")}"></label><label class="ass-campo corto"><small>Codice prezzario</small><input data-cv="${i}:cod" value="${esc(v.cod || "")}"></label>
        <label class="ass-campo"><small>Descrizione</small><textarea data-cv="${i}:descr" rows="2">${esc(v.descr || "")}</textarea></label>
        <label class="ass-campo corto"><small>U.M.</small><select data-cv="${i}:um">${UM.map((u) => `<option${u === v.um ? " selected" : ""}>${u}</option>`).join("")}</select></label>
        <label class="ass-campo corto"><small>Parti uguali</small><input inputmode="decimal" data-cv="${i}:n" value="${esc(v.n ?? "")}"></label><label class="ass-campo corto"><small>Lungh.</small><input inputmode="decimal" data-cv="${i}:l" value="${esc(v.l ?? "")}"></label>
        <label class="ass-campo corto"><small>Largh.</small><input inputmode="decimal" data-cv="${i}:b" value="${esc(v.b ?? "")}"></label><label class="ass-campo corto"><small>H / peso</small><input inputmode="decimal" data-cv="${i}:h" value="${esc(v.h ?? "")}"></label>
        <label class="ass-campo corto"><small>Quantità${[v.n, v.l, v.b, v.h].some((x) => String(x ?? "").trim()) ? " (calcolata)" : ""}</small><input inputmode="decimal" data-cv="${i}:q" value="${[v.n, v.l, v.b, v.h].some((x) => String(x ?? "").trim()) ? n2(q) : esc(v.q ?? "")}"${[v.n, v.l, v.b, v.h].some((x) => String(x ?? "").trim()) ? " readonly" : ""}></label>
        <label class="ass-campo corto"><small>Prezzo unit. €</small><input inputmode="decimal" data-cv="${i}:pu" value="${esc(v.pu ?? "")}"></label><label class="ass-campo corto"><small>% manodopera</small><input inputmode="decimal" data-cv="${i}:mo" value="${esc(v.mo ?? "")}"></label></div>${v.nota ? `<small class="ass-nota">${esc(v.nota)}</small>` : ""}</div>`; }).join("")}
      <button class="mini" data-cadd>＋ Aggiungi voce</button>
      <div class="ass-scheda ass-tot"><div data-tcap class="ass-tcap">${capsHtml(T)}</div>
        <div><span>Importo lavori</span><b data-t="lav">${euro(T.lav)}</b></div>
        <div><span>Oneri sicurezza <input class="ass-mini-in" inputmode="decimal" data-cs="sicV" value="${esc(d.sicV)}"><select data-cs="sicT"><option${d.sicT === "%" ? " selected" : ""}>%</option><option${d.sicT === "€" ? " selected" : ""}>€</option></select></span><span data-t="sic">${euro(T.sic)}</span></div>
        <div><span>Totale imponibile</span><b data-t="imp">${euro(T.imp)}</b></div>
        <div><span>IVA <input class="ass-mini-in" inputmode="decimal" data-cs="iva" value="${esc(d.iva)}"> %</span><span data-t="iva">${euro(T.iva)}</span></div>
        <div class="ass-totale"><span>TOTALE</span><b data-t="tot">${euro(T.tot)}</b></div></div>
      <div class="ass-scheda ass-tot"><div><span>👷 Incidenza manodopera</span><b data-t="mo">${euro(T.mo)}</b></div><small class="ass-nota" data-t2="moPerc">${n2(T.moPerc)}% dei lavori (compila "% manodopera" nelle voci)</small></div>
      <details class="ass-sez"><summary>📋 Quadro economico</summary><div class="ass-tot">
        <div><span>A) Lavori + sicurezza</span><b>${euro(T.imp)}</b></div>
        ${[["impr", "Imprevisti", 5], ["tec", "Spese tecniche", 10], ["cassa", "Cassa previdenza su spese tecniche", 4], ["ivatec", "IVA su spese tecniche", 22]].map(([k, l, def]) => `<div><span>${l} <input class="ass-mini-in" inputmode="decimal" data-cq="${k}" value="${esc((d.qe || {})[k] ?? def)}"> %</span><span data-t="qe_${k}">${euro(T.qe[{ impr: "impr", tec: "tec", cassa: "cassa", ivatec: "ivaTec" }[k]])}</span></div>`).join("")}
        <div><span>IVA sui lavori (${esc(d.iva)}%)</span><span>${euro(T.iva)}</span></div>
        <div><span>Altre somme € <input class="ass-mini-in" inputmode="decimal" data-cq="altre" value="${esc((d.qe || {}).altre ?? "")}"></span><span data-t="qe_altre">${euro(T.qe.altre)}</span></div>
        <div><span>B) Somme a disposizione</span><b data-t="qe_B">${euro(T.qe.B)}</b></div>
        <div class="ass-totale"><span>TOTALE A+B</span><b data-t="qe_tot">${euro(T.qe.tot)}</b></div></div></details>
      <div class="ass-az"><button class="mini" data-cexp="xls">⬇️ Excel</button><button class="mini" data-cexp="doc">⬇️ Word</button><button class="mini" data-cexp="ep">⬇️ Elenco prezzi</button><button class="mini" data-cexp="rdo">⬇️ Richiesta di offerta</button><button class="mini" data-ass-disc>📄 Disciplinare tecnico (IA)</button></div>
      ${bloccoPrezzario()}`;
  }
  // ---------- 💶 PREZZARIO UFFICIALE (v214, prezzario.js): codici e prezzi veri della Regione Campania nei computi ----------
  const UM_PZ = (u) => { const x = String(u || "").toLowerCase().replace(/\s+/g, ""); return { m: "m", ml: "m", m2: "m²", "m²": "m²", mq: "m²", m3: "m³", "m³": "m³", mc: "m³", kg: "kg", t: "t", cad: "cad", cadauno: "cad", n: "cad", acorpo: "a corpo", ora: "ore", ore: "ore", h: "ore", l: "l", lt: "l", "%": "%" }[x] || ""; };
  function bloccoPrezzario() {
    const S = window.PREZZARIO && window.PREZZARIO.stato(), anno = new Date().getFullYear();
    if (window.PREZZARIO && !A.pzAvvChk) { A.pzAvvChk = true; window.PREZZARIO.avviso().then((x) => { if (x) { A.pzAvv = x; aggiorna(); } }); }
    const carica = `<label class="mini">${S ? "🔄 Carica un'edizione nuova" : "📂 Carica il file della Regione"}<input type="file" accept=".xls,.xlsx,.csv,.xml,.ods" id="ass-pzfile" hidden></label>`;
    if (!S) return `<div class="ass-nota ass-pz"><b>💶 Prezzario ufficiale della Campania</b><br>${localStorage.getItem("ass_prezzario_perso") ? "⚠️ Il prezzario che avevi caricato non c'è più sul telefono (memoria liberata): ricaricalo. " : ""}Per avere codici e prezzi veri (non stimati dall'IA): apri il <a href="https://prezzario.regione.campania.it/" target="_blank" rel="noopener">portale del prezzario della Regione</a>, scarica l'elenco prezzi in Excel, CSV o XML e caricalo qui. Resta sul telefono. ${carica}${A.pzErr ? `<br>⚠️ ${esc(A.pzErr)}` : ""}${A.pzIn ? "<br>⏳ Leggo il prezzario…" : ""}</div>`;
    const vecchio = S.anno < anno;
    return `<div class="ass-nota ass-pz"><b>💶 Prezzario Campania ${S.anno}</b> · ${S.n.toLocaleString("it-IT")} voci, caricato il ${dIt(S.d)}. Tocca «🔎 Prezzario» su una voce per il codice e il prezzo ufficiali; le voci proposte dall'IA usano questi prezzi.
      ${vecchio ? `<br>⚠️ È di un anno passato: controlla sul <a href="https://prezzario.regione.campania.it/" target="_blank" rel="noopener">portale</a> se c'è l'edizione ${anno}.` : ""}${A.pzAvv ? `<br>🛰️ La sentinella ha visto un cambio sulla pagina del prezzario della Regione (${esc(String(A.pzAvv.d || "").slice(0, 10))}): può essere un aggiornamento, controlla e ricarica.` : ""} ${carica}${A.pzErr ? `<br>⚠️ ${esc(A.pzErr)}` : ""}${A.pzIn ? "<br>⏳ Leggo il prezzario…" : ""}</div>`;
  }
  function risultatiPrezzario(i) {
    if (!A.pzRis || A.pzRis.i !== i) return "";
    if (!A.pzRis.L.length) return `<p class="ass-nota">Nessuna voce del prezzario somiglia a questa descrizione: prova a scriverla con le parole del prezzario.</p>`;
    return `<div class="ass-pzris">${A.pzRis.L.map((x, k) => `<div class="ass-comp"><span><b>${esc(x.cod)} · ${euro(x.prezzo)}${x.um ? "/" + esc(x.um) : ""}</b><small>${esc(x.descr.slice(0, 220))}</small></span><button class="mini ass-si" data-ass-pzusa="${i}|${k}">Usa</button></div>`).join("")}</div>`;
  }
  // candidati del prezzario per l'IA che propone le voci (codici e prezzi veri da usare)
  function istrPrezzario(testo) {
    const S = window.PREZZARIO && window.PREZZARIO.stato(); if (!S) return "";
    const L = window.PREZZARIO.cerca(testo, 60); if (!L.length) return "";
    return `\n\nVOCI DEL PREZZARIO UFFICIALE REGIONE CAMPANIA ${S.anno} (usa QUESTI codici e prezzi quando una voce corrisponde, mettendo il codice nel campo "cod"; se nessuna corrisponde lascia "cod" vuoto e stima il prezzo):\n${L.map((x) => `${x.cod} | ${x.descr.slice(0, 170)} | ${x.um} | ${x.prezzo}`).join("\n")}`;
  }
  const capsHtml = (T) => (Object.keys(T.caps).length > 1 ? Object.entries(T.caps).map(([c, x]) => `<div><span>${esc(c)}</span><span>${euro(x)}</span></div>`).join("") + "<hr>" : "");
  function aggiornaComputoDom() {
    const p = pratica(A.aperta); if (!p) return; const d = datiComputo(p), T = totaliComputo(d);
    d.voci.forEach((v, i) => {
      const calc = [v.n, v.l, v.b, v.h].some((x) => String(x ?? "").trim()), q = quantita(v);
      const qi = document.querySelector(`[data-cv="${i}:q"]`);
      if (qi) { if (calc) { qi.value = n2(q); qi.readOnly = true; } else if (qi.readOnly) { qi.readOnly = false; qi.value = v.q ?? ""; } }
      const im = document.querySelector(`[data-imp="${i}"]`); if (im) im.textContent = euro(q * numIt(v.pu));
    });
    for (const k of ["lav", "sic", "imp", "iva", "tot", "mo"]) { const e = document.querySelector(`[data-t="${k}"]`); if (e) e.textContent = euro(T[k]); }
    for (const k of ["impr", "tec", "cassa", "ivaTec", "altre", "B", "tot"]) { const e = document.querySelector(`[data-t="qe_${k === "ivaTec" ? "ivatec" : k}"]`); if (e) e.textContent = euro(T.qe[k]); }
    const mp = document.querySelector('[data-t2="moPerc"]'); if (mp) mp.textContent = `${n2(T.moPerc)}% dei lavori (compila "% manodopera" nelle voci)`;
    const c = document.querySelector("[data-tcap]"); if (c) c.innerHTML = capsHtml(T);
  }
  function salvaCampoComputo(el) {
    const p = pratica(A.aperta); if (!p) return; const d = datiComputo(p);
    const vA = () => d.voci[Math.min(A.anVoce || 0, d.voci.length - 1)];
    if (el.dataset.ca) vA()[el.dataset.ca] = el.value;
    if (el.dataset.car) { const [k, f] = el.dataset.car.split(":"); (vA().an[+k] || {})[f] = el.value; }
    if (el.dataset.co) { const [k, f] = el.dataset.co.split(":"); d.offerte[+k][f] = el.value; }
    if (el.dataset.cop) { const [k, i] = el.dataset.cop.split(":"); (d.offerte[+k].prezzi = d.offerte[+k].prezzi || {})[i] = el.value; }
    if (el.dataset.sal) { const [k, f] = el.dataset.sal.split(":"); d.sal[+k][f] = el.value; }
    if (el.dataset.salq) { const [k, i] = el.dataset.salq.split(":"); (d.sal[+k].q = d.sal[+k].q || {})[i] = el.value; }
    if (el.dataset.cs) d[el.dataset.cs] = el.value;
    if (el.dataset.cq) (d.qe = d.qe || {})[el.dataset.cq] = el.value;
    if (el.dataset.cv) { const [i, k] = el.dataset.cv.split(":"); if (d.voci[+i]) d.voci[+i][k] = el.value; }
    p.agg = Date.now(); salvaListaPresto();
  }
  function tabellaComputo(p, xls) {
    const d = datiComputo(p), T = totaliComputo(d), td = (x, num) => `<td${num ? ' style="text-align:right' + (xls ? ";mso-number-format:'0.00'" : "") + '"' : ""}>${x}</td>`;
    const fmt = (x) => (xls ? x.toFixed(2) : n2(x));
    let rows = "", cap = null;
    d.voci.forEach((v, i) => {
      if ((v.cap || "") !== cap) { cap = v.cap || ""; if (cap) rows += `<tr><td colspan="7" style="background:#eee;font-weight:bold">${esc(cap)}</td></tr>`; }
      const q = quantita(v);
      rows += `<tr>${td(i + 1)}${td(esc(v.cod || ""))}${td(esc(v.descr || "") + ([v.n, v.l, v.b, v.h].some((x) => String(x ?? "").trim()) ? `<br><small>${[v.n, v.l, v.b, v.h].map((x) => String(x ?? "").trim() || "–").join(" × ")}</small>` : ""))}${td(esc(v.um || ""))}${td(fmt(q), 1)}${td(fmt(numIt(v.pu)), 1)}${td(fmt(q * numIt(v.pu)), 1)}</tr>`;
    });
    const tr = (l, x) => `<tr><td colspan="6" style="text-align:right;font-weight:bold">${l}</td>${td(fmt(x), 1)}</tr>`;
    return `<table border="1" cellspacing="0" cellpadding="4" style="border-collapse:collapse;width:100%;font-size:10pt"><tr style="background:#ddd"><th>N.</th><th>Codice</th><th>Descrizione</th><th>U.M.</th><th>Quantità</th><th>Prezzo €</th><th>Importo €</th></tr>${rows}
      ${tr("Importo lavori", T.lav)}${tr(`Oneri della sicurezza${d.sicT === "%" ? ` (${d.sicV || 0}%)` : ""}`, T.sic)}${tr("Totale imponibile", T.imp)}${tr(`IVA ${d.iva || 0}%`, T.iva)}${tr("TOTALE", T.tot)}</table>`;
  }
  function tabellaSemplice(p, prezzi) {
    const d = datiComputo(p);
    return `<table border="1" cellspacing="0" cellpadding="4" style="border-collapse:collapse;width:100%;font-size:10pt"><tr style="background:#ddd"><th>N.</th><th>Codice</th><th>Descrizione</th><th>U.M.</th>${prezzi ? "<th>Prezzo unitario €</th>" : "<th>Quantità</th><th>Prezzo unitario offerto €</th><th>Importo €</th>"}</tr>${d.voci.map((v, i) => `<tr><td>${i + 1}</td><td>${esc(v.cod || "")}</td><td>${esc(v.descr || "")}</td><td>${esc(v.um || "")}</td>${prezzi ? `<td style="text-align:right">${n2(numIt(v.pu))}</td>` : `<td style="text-align:right">${n2(quantita(v))}</td><td></td><td></td>`}</tr>`).join("")}</table>`;
  }
  function quadroHtml(p) {
    const d = datiComputo(p), T = totaliComputo(d), q = d.qe || {}, r = (l, x, b) => `<tr><td${b ? ' style="font-weight:bold"' : ""}>${l}</td><td style="text-align:right${b ? ";font-weight:bold" : ""}">${n2(x)}</td></tr>`;
    return `<h3>QUADRO ECONOMICO</h3><table border="1" cellspacing="0" cellpadding="4" style="border-collapse:collapse;font-size:10pt">${r("A.1 Lavori", T.lav)}${r("A.2 Oneri della sicurezza", T.sic)}${r("A) Totale lavori", T.imp, 1)}${r(`B.1 Imprevisti (${q.impr ?? 5}%)`, T.qe.impr)}${r(`B.2 Spese tecniche (${q.tec ?? 10}%)`, T.qe.tec)}${r(`B.3 Cassa previdenza (${q.cassa ?? 4}%)`, T.qe.cassa)}${r(`B.4 IVA sui lavori (${d.iva}%)`, T.iva)}${r(`B.5 IVA su spese tecniche (${q.ivatec ?? 22}%)`, T.qe.ivaTec)}${T.qe.altre ? r("B.6 Altre somme", T.qe.altre) : ""}${r("B) Totale somme a disposizione", T.qe.B, 1)}${r("TOTALE A+B", T.qe.tot, 1)}</table>${T.mo ? `<p>Incidenza della manodopera: € ${n2(T.mo)} (${n2(T.moPerc)}% dei lavori).</p>` : ""}`;
  }
  function esportaComputo(tipo) {
    const p = pratica(A.aperta); if (!p) return;
    const titoli = { ep: "ELENCO PREZZI UNITARI", rdo: "RICHIESTA DI OFFERTA" };
    const S = segnaposto(p.id), v = (k) => S[k][0] || "";
    const testa = `<h2>${titoli[tipo] || "COMPUTO METRICO ESTIMATIVO"}</h2><p><b>Committente:</b> ${esc(v("CLIENTE.INTESTAZIONE") || "")}<br><b>Lavori:</b> ${esc(p.titolo)}${v("IMMOBILE.INDIRIZZO") || v("IMMOBILE.COMUNE") ? `<br><b>Immobile:</b> ${esc([v("IMMOBILE.INDIRIZZO"), v("IMMOBILE.COMUNE")].filter(Boolean).join(", "))}${v("IMMOBILE.CATASTO") ? " – " + esc(v("IMMOBILE.CATASTO")) : ""}` : ""}<br><b>Data:</b> ${new Date().toLocaleDateString("it-IT")}</p>`;
    const firma = `<p style="margin-top:30pt">Il tecnico<br>${esc(v("TECNICO.NOME"))}${v("TECNICO.ALBO") ? "<br>" + esc(v("TECNICO.ALBO")) : ""}</p>`;
    const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><style>body{font-family:Calibri,Arial;font-size:11pt}</style></head><body>${tipo === "qc" ? testa.replace(/<h2>.*?<\/h2>/, "") + htmlQuadroComparativo(p) : tipo === "sal" ? testa.replace(/<h2>.*?<\/h2>/, "") + htmlSal(p) + firma.replace("Il tecnico", "Il direttore dei lavori") : ""}${tipo === "qc" || tipo === "sal" ? "" : testa}${tipo === "qc" || tipo === "sal" ? "" : tipo === "ep" ? tabellaSemplice(p, true) : tipo === "rdo" ? `<p>Si richiede la migliore offerta per l'esecuzione delle lavorazioni sotto elencate, indicando i prezzi unitari e gli importi. Oneri della sicurezza non soggetti a ribasso: € ${n2(totaliComputo(datiComputo(p)).sic)}.</p>` + tabellaSemplice(p, false) + `<p>Data ______ &nbsp; Timbro e firma dell'impresa ____________________</p>` : tabellaComputo(p, tipo === "xls") + (tipo === "doc" ? quadroHtml(p) : "")}${tipo === "rdo" || tipo === "qc" || tipo === "sal" ? (tipo === "qc" ? firma : "") : firma}</body></html>`;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["﻿" + html], { type: tipo === "xls" ? "application/vnd.ms-excel" : "application/msword" }));
    a.download = `${{ ep: "Elenco prezzi", rdo: "Richiesta di offerta", qc: "Quadro comparativo", sal: `SAL ${(Math.min(A.salN ?? 99, (datiComputo(p).sal || []).length - 1)) + 1}` }[tipo] || "Computo"} - ${p.titolo.replace(/[^\w\- àèéìòù]+/gi, "").trim().slice(0, 40)}.${tipo === "xls" ? "xls" : "doc"}`;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  async function proponiVoci() {
    const p = pratica(A.aperta); if (!p || A.attesa) return;
    const d = datiComputo(p);
    if (!String(d.descr || "").trim()) { A.errore = "Scrivi prima una descrizione dei lavori."; aggiorna(); return; }
    A.errore = ""; A.attesa = true; A.annullato = false; A.inPratica = p.id; aggiorna();
    try {
      const r = await rispondi(`Lavori da computare: ${d.descr}\n${(p.imm || {}).comune ? "Comune: " + p.imm.comune : ""}\nVoci già presenti: ${d.voci.map((v) => v.descr).filter(Boolean).join("; ") || "nessuna"}` + istrPrezzario(d.descr), {
        istr: "Prepara le voci di un COMPUTO METRICO ESTIMATIVO per questi lavori, nell'ordine di esecuzione, raggruppate in capitoli (es. Demolizioni, Impianti, Finiture). Rispondi SOLO con un array JSON valido, senza testo prima o dopo e senza ```, con oggetti: {\"cap\": capitolo, \"descr\": descrizione tecnica completa della voce come in un prezzario, \"um\": una tra m, m², m³, kg, t, cad, a corpo, ore, l, \"q\": quantità stimata (numero), \"pu\": prezzo unitario indicativo in euro (numero) coerente con il Prezzario Regione Campania, \"nota\": come hai stimato la quantità}. Non inventare codici prezzario.",
        cerca: d.descr });
      const j = r.testo.slice(r.testo.indexOf("["), r.testo.lastIndexOf("]") + 1);
      const voci = JSON.parse(j).filter((v) => v && v.descr);
      if (!voci.length) throw new Error("Nessuna voce proposta");
      // 💶 se il codice è nel prezzario ufficiale, prezzo e unità sono quelli della Regione (mai quelli dell'IA)
      const PZ = window.PREZZARIO && window.PREZZARIO.stato() ? window.PREZZARIO : null, anno = PZ ? PZ.stato().anno : 0;
      const trova = (cod) => (PZ && cod ? PZ.voce(cod) : null);
      voci.forEach((v) => { const u = trova(v.cod);
        d.voci.push(u ? { cap: v.cap || "", cod: u.cod, descr: String(v.descr), um: UM_PZ(u.um) || (UM.includes(v.um) ? v.um : "cad"), q: String(v.q ?? "").replace(".", ","), pu: String(u.prezzo).replace(".", ","), nota: `Prezzario Campania ${anno}, voce ${u.cod}${v.nota ? " · IA: " + v.nota : ""}` }
          : { cap: v.cap || "", descr: String(v.descr), um: UM.includes(v.um) ? v.um : "cad", q: String(v.q ?? "").replace(".", ","), pu: String(v.pu ?? "").replace(".", ","), nota: v.nota ? "IA: " + v.nota + " — prezzo da verificare" : "Prezzo da verificare" }); });
      p.agg = Date.now(); salvaLista();
    } catch (e) {
      A.errore = e.message === "ANNULLATO" ? "" : e instanceof SyntaxError ? "L'IA non ha restituito voci leggibili: riprova." : e.stato === 429 ? "Limite gratuito di Google raggiunto: riprova più tardi." : "Errore: " + e.message;
    }
    A.attesa = false; A.inPratica = null; aggiorna();
  }
  // una sola sezione attiva alla volta (stesso ordine di render): evita due voci accese e la barra che salta
  const sez = () => A.imparare || A.acc ? "acc" : A.agenda ? "age" : A.bacheca ? "bacheca" : A.incassi ? "inc" : A.calcoli ? "calc" : A.rubrica ? "rub" : A.cervello ? "cerv" : "prat";
  const azzeraSez = () => { A.acc = A.imparare = A.agenda = A.bacheca = A.incassi = A.calcoli = A.rubrica = A.cervello = false; A.uso = false; };
  function render() {
    if (!haIA() || A.impost) return schermataChiave();
    const f = figura();
    const conta = (fid) => PR.filter((p) => p.fig === fid && p.stato === "aperta").length;
    const conta2 = (fid) => PR.filter((p) => p.stato === "aperta" && squadra(p).includes(fid)).length;
    const sz = sez(), nAp = PR.filter((p) => p.stato === "aperta").length;
    const tile = (k, attr, ic, nome, n) => `<button class="ass-sez-b${sz === k ? " on" : ""}" ${attr}${sz === k ? ' aria-current="true"' : ""}><span>${ic}</span><small>${nome}${n ? ` <i>${n}</i>` : ""}</small></button>`;
    let h = A.aperta && pratica(A.aperta) ? "" : `<div class="ass-sez">${tile("acc", "data-ass-acc", "🚪", "Accoglienza")}${tile("prat", "data-ass-prat", "🏢", "Pratiche", nAp)}${tile("rub", "data-ass-rub", "📇", "Rubrica", CL.length)}${tile("calc", "data-ass-calc", "🧮", "Calcolatori")}${tile("inc", "data-ass-inc", "💶", "Compensi")}${tile("age", "data-ass-age", "📅", "Agenda")}${tile("bacheca", "data-ass-bacheca", "🗂️", "Bacheca")}<button class="ass-sez-b" data-ass-mappa><span>🗺️</span><small>Mappa</small></button>${tile("cerv", "data-ass-cerv", "🧠", "Cervello", cervello().length)}</div>${pannelloSquadraStato()}`
      + (sz === "prat" || sz === "acc" ? `<div class="ass-fig ass-prof"><button class="chip${A.tutte && sz === "prat" ? " on" : ""}" data-ass-tutte>🏢 Tutte <small>${nAp}</small></button>${((ST) => FIGURE.map((x) => `<button class="chip${x.id === f.id && !A.tutte && sz === "prat" ? " on" : ""}" data-ass-fig="${x.id}">${ST[x.id] ? pallino(ST[x.id].s) + " " : ""}${x.ic} ${esc(x.nome)}${conta2(x.id) ? ` <small>${conta2(x.id)}</small>` : ""}</button>`).join(""))(statoTecnici())}</div>` : "");
    if (!(A.aperta && pratica(A.aperta))) h = `<div class="ass-cerca-st"><input id="ass-cerca-st" type="search" placeholder="Cerca clienti, pratiche, documenti" value="${esc(A.cerca || "")}" autocomplete="off" enterkeyhint="search">${A.cerca ? `<button class="mini" data-ass-cercax aria-label="Cancella">✕</button>` : ""}${chipUso()}<button class="mini ass-uso-b" data-ass-imp aria-label="Chiavi IA">🔑</button></div>` + (A.cerca && nQ(A.cerca).length >= 2 ? pannelloCerca() : "") + h;
    if (A.uso && !(A.aperta && pratica(A.aperta))) h = h.replace(/(<div class="ass-cerca-st">[\s\S]*?<\/div>)/, (m) => m + pannelloUso());
    if (A.avviso && A.avviso.pid !== A.aperta && pratica(A.avviso.pid)) h = `<div class="ass-avviso">${esc(A.avviso.t)} <small>in «${esc(pratica(A.avviso.pid).titolo)}»</small><button class="mini ass-si" data-ass-apriavv>📁 Apri</button><button class="mini" data-ass-avvisox aria-label="Chiudi">✕</button></div>` + h;
    if ((A.attesa && A.inPratica && A.inPratica !== A.aperta) || (A.coda.length && !(A.attesa && A.inPratica === A.aperta))) h = `<div class="ass-lavori">⏳ ${A.attesa ? `Al lavoro: ${esc(A.inCorso || "")}${pratica(A.inPratica) ? ` <small>(${esc(pratica(A.inPratica).titolo)})</small>` : ""}` : ""}${A.coda.length ? ` · ${A.coda.length} in coda` : ""}</div>` + h;
    { const ub = get("ass_ultimo_backup", 0), gg = Math.floor((Date.now() - ub) / 864e5); if (PR.length && (!ub || gg >= 7) && !A.aperta) h += `<div class="ass-backup">💾 ${ub ? `Ultima copia di sicurezza ${gg} giorni fa` : "Non hai ancora fatto una copia di sicurezza"}: pratiche, clienti e documenti esistono solo su questo telefono. <button class="mini ass-si" data-ass-backup>Fai la copia ora</button></div>`; }
    if (!(A.aperta && pratica(A.aperta)) && !A.agenda && !A.bacheca && !A.cervello) h += buongiorno() + boxCondivisi() + boxTelegram() + capo() + bloccoDocumenti() + bloccoDopo() + caffe() + agenteNorme();
    if (!(A.aperta && pratica(A.aperta)) && !A.agenda && !A.cervello && get("ass_punto", "") !== lunedi() && PR.some((p) => p.stato === "aperta" && !p.corso && p.n)) h += puntoSettimana(true);
    if (A.imparare && !(A.aperta && pratica(A.aperta))) return h + renderImparare();
    if (A.acc && !(A.aperta && pratica(A.aperta))) return h + renderAccoglienza();
    if (A.agenda) return h + renderAgenda();
    if (A.bacheca) return h + renderBacheca();
    if (A.incassi) return h + renderIncassi();
    if (A.calcoli && window.CALCOLI) return h + window.CALCOLI.render(A.tutte ? null : A.fig);
    if (A.rubrica) return h + renderRubrica();
    if (A.cervello && !(A.aperta && pratica(A.aperta))) return h + renderCervello();
    if (A.aperta && pratica(A.aperta) && A.modulo) return h + renderModulo(f, pratica(A.aperta), A.modulo);
    return h + (A.aperta && pratica(A.aperta) ? renderPratica(f, pratica(A.aperta)) : renderStudio(f));
  }
  const campi = (pref, L, o) => L.map(([k, l]) => `<label class="ass-campo${["cap", "prov", "foglio", "particella", "sub"].includes(k) ? " corto" : ""}"><small>${esc(l)}</small><input data-campo="${pref}.${k}" type="${k === "email" || k === "pec" ? "email" : k === "tel" ? "tel" : "text"}" value="${esc((o || {})[k] || "")}" autocomplete="off"></label>`).join("");
  const leggiCampi = (pref) => { const o = {}; document.querySelectorAll(`[data-campo^="${pref}."]`).forEach((i) => { const k = i.dataset.campo.split(".")[1]; let v = i.value.trim(); if (["cf", "cflegale", "piva", "sdi"].includes(k)) v = v.replace(/\s+/g, "").toUpperCase(); if (v) o[k] = v; }); return o; };
  function moduloCliente(sel) {
    return `<label class="ass-campo"><small>Committente</small><select id="ass-cli"><option value="">— Nessuno / lo aggiungo dopo —</option><option value="nuovo"${sel === "nuovo" ? " selected" : ""}>＋ Nuovo cliente…</option>${CL.slice().sort((a, b) => a.nome.localeCompare(b.nome)).map((c) => `<option value="${c.id}"${c.id === sel ? " selected" : ""}>${esc(c.nome)}${c.cf ? " · " + esc(c.cf) : ""}</option>`).join("")}</select></label>`;
  }
  function renderRubrica() {
    const ic = (c) => ({ azienda: "🏢", ente: "🏛️" }[c.tipo] || "👤");
    if (A.cliEdit) {
      const c = A.cliEdit === "nuovo" ? {} : cliente(A.cliEdit);
      if (!c) { A.cliEdit = null; return renderRubrica(); }
      const prat = PR.filter((p) => p.cliente === c.id);
      return `<div class="ass-ph"><button class="mini" data-ass-rubl>← Rubrica</button><b>${A.cliEdit === "nuovo" ? "Nuovo cliente" : ic(c) + " " + esc(c.nome)}</b></div>
        ${A.cliEdit !== "nuovo" ? schedaAmico(c) : ""}
        <div class="ass-nuova">${formCliente(c)}<button class="pop-btn" data-ass-clisalva>Salva</button>${A.cliEdit !== "nuovo" ? `<button class="mini" data-ass-clidel>🗑️ Elimina cliente</button>` : ""}</div>
        ${((x) => x ? `<div class="ass-docs ass-dormi"><b>💤 Da risentire</b>${A.dmErr ? `<p class="ass-err">${esc(A.dmErr)}</p>` : ""}${cardDormiente(x)}</div>` : (c.idee || {}).t ? `<div class="ass-docs ass-dormi"><b>💡 Idee da proporgli</b><div class="ass-dorm-idee">${md(c.idee.t, { news: [], atti: [], bandi: [] })}</div></div>` : "")(A.cliEdit !== "nuovo" && dormienti().find((y) => y.c.id === c.id))}${scadenzarioCliente(c)}${(c.profilo || []).length ? `<div class="ass-docs"><b>🧠 Cosa sappiamo di questo cliente</b><ul>${c.profilo.slice(-12).map((x) => `<li>${esc(x.t)}</li>`).join("")}</ul></div>` : ""}${A.cliEdit !== "nuovo" ? `<button class="pop-btn ass-nc" data-ass-npcli="${c.id}">＋ Nuova pratica per questo cliente</button>` : ""}${prat.length ? `<div class="ass-docs"><b>📁 Fascicolo: pratiche di questo cliente (${prat.length})</b>${prat.map((p) => { const fg = FIGURE.find((x) => x.id === p.fig) || {}; return `<button class="ass-faldone" data-ass-vaip="${p.id}"><span class="ass-ic">${fg.ic || "📁"}</span><span class="ass-ft"><b>${esc(p.titolo)}</b><small>${esc(fg.nome || "")} · ${p.stato === "aperta" ? "in corso" : "archiviata"} · agg. ${dataB(p.agg)}</small></span></button>`; }).join("")}</div>` : ""}
        ${A.cliEdit !== "nuovo" && intestazione(c) ? `<div class="ass-scheda"><small>Come apparirà nei documenti:</small><br>${esc(intestazione(c))}</div>` : ""}`;
    }
    const q = (A.rq || "").toLowerCase();
    const lista = CL.filter((c) => !q || `${c.nome} ${c.cf || ""} ${c.piva || ""} ${c.comune || ""}`.toLowerCase().includes(q)).sort((a, b) => a.nome.localeCompare(b.nome));
    return `<div class="ass-st-top"><b>📇 Rubrica clienti</b><button class="pop-btn" data-ass-clinuovo>＋ Nuovo cliente</button></div>${A.dmErr ? `<p class="ass-err">${esc(A.dmErr)}</p>` : ""}${pannelloDormienti()}
      ${CL.length > 4 ? `<input id="ass-rq" class="ass-cerca" type="search" placeholder="Cerca per nome, C.F., P.IVA, Comune" value="${esc(A.rq || "")}">` : ""}
      ${lista.length ? lista.map((c) => `<button class="ass-faldone" data-ass-cli="${c.id}"><span class="ass-ic">${ic(c)}</span><span class="ass-ft"><b>${esc(c.nome)}${(c.amico || {}).nuovo ? ` <small class="ass-nuovo">🤝 novità</small>` : ""}</b><small>${esc([c.cf || c.piva, c.comune].filter(Boolean).join(" · ") || "dati da completare")}</small><small>${((k) => k === 1 ? "1 pratica" : k + " pratiche")(PR.filter((p) => p.cliente === c.id).length)}</small></span></button>`).join("") : `<div class="ass-vuoto"><p>${CL.length ? "Nessun cliente trovato." : "Nessun cliente. Aggiungili qui o quando crei una pratica: i loro dati compariranno da soli in relazioni, lettere e istanze."}</p></div>`}
      <p class="ass-nota">I dati dei clienti restano solo su questo telefono (inclusi nella copia di sicurezza). All'IA arrivano solo segnaposto, compilati poi sul telefono.</p>`;
  }
  // ---------- compensi della pratica ----------
  const eur = (x) => (x || 0).toLocaleString("it-IT", { style: "currency", currency: "EUR" });
  const numC = (v) => { const x = parseFloat(String(v ?? "").replace(/\./g, "").replace(",", ".")); return isFinite(x) ? x : 0; };
  function contiPratica(p) {
    const c = p.comp || {}, inc = (c.inc || []).reduce((t, x) => t + numC(x.imp), 0), sp = (c.spese || []).reduce((t, x) => t + numC(x.imp), 0), patt = numC(c.patt);
    return { patt, inc, sp, resta: Math.max(0, patt - inc), margine: inc - sp };
  }
  function renderCompensi(p) {
    const c = p.comp = p.comp || {}, k = contiPratica(p);
    const lista = (tipo, L) => (L || []).map((x, i) => `<div class="ass-comp"><span><b>${eur(numC(x.imp))}</b><small>${esc(x.data || "")}${x.nota ? " · " + esc(x.nota) : ""}</small></span><button class="mini" data-cdx="${tipo}:${i}">✕</button></div>`).join("");
    const tar = numC(get("ass_tariffa", ""));
    return `<div class="ass-docs"><b>⏱️ Tempo dedicato</b><div class="ass-comp"><span><b>${fmtMin(minTempo(p))}</b><small>${((p.tempo || {}).s || []).length} sessioni${tar ? " · valore a " + eur(tar) + "/h: " + eur(minTempo(p) / 60 * tar) : ""}</small></span><button class="mini" data-ass-timer>${(p.tempo || {}).on ? "⏸ Ferma" : "▶️ Avvia"}</button></div><label class="ass-campo"><small>Tariffa oraria dello studio (€/h, facoltativa)</small><input id="ass-tariffa" type="text" inputmode="decimal" value="${esc(get("ass_tariffa", ""))}"></label></div><div class="ass-docs"><b>💶 Compensi della pratica</b>
      <label class="ass-campo"><small>Compenso pattuito (€, oltre IVA e cassa)</small><input inputmode="decimal" data-cpatt value="${esc(c.patt || "")}"></label>
      <div class="ass-tot">${[["Pattuito", k.patt], ["Incassato", k.inc], ["Da incassare", k.resta], ["Spese anticipate", k.sp]].map(([l, x]) => `<div><span>${l}</span><b>${eur(x)}</b></div>`).join("")}<div class="ass-totale"><span>Margine (incassato − spese)</span><b>${eur(k.margine)}</b></div></div>
      ${k.patt ? `<div class="ass-barra"><i style="width:${Math.min(100, (k.inc / k.patt) * 100).toFixed(0)}%"></i></div>` : ""}
      <b class="ass-sub">Incassi</b>${lista("inc", c.inc) || `<p class="ass-nota">Nessun incasso registrato.</p>`}
      <b class="ass-sub">Spese anticipate (bolli, diritti, visure…)</b>${lista("spese", c.spese) || `<p class="ass-nota">Nessuna spesa.</p>`}
      <div class="ass-griglia"><label class="ass-campo corto"><small>Importo €</small><input inputmode="decimal" id="cmp-imp"></label><label class="ass-campo corto"><small>Data</small><input type="date" id="cmp-data" value="${new Date().toISOString().slice(0, 10)}"></label><label class="ass-campo"><small>Nota (es. acconto, bonifico, diritti SUE)</small><input id="cmp-nota"></label></div>
      <div class="ass-az"><button class="pop-btn" data-cadd2="inc">＋ Incasso</button><button class="pop-btn sec" data-cadd2="spese">＋ Spesa</button></div></div>`;
  }
  // 📋 MODELLI DI PRATICA (v210, idea dai modelli di AppFlowy): una pratica nuova parte già con il professionista giusto, la squadra,
  // la checklist dei passi, i documenti da chiedere al cliente e l'obiettivo. È un punto di partenza: i tecnici verificano sul web
  // le regole del Comune e le novità prima di procedere (le checklist non sostituiscono la verifica).
  const MODELLI_PRATICA = [
    { id: "cila", ic: "🧱", nome: "CILA", tit: "CILA", fig: "geometra", team: ["commercialista"], ob: "Lavori di manutenzione straordinaria in regola, con le detrazioni fiscali se spettano.",
      doc: ["documento d'identità e codice fiscale del proprietario", "atto di provenienza (rogito, successione)", "visura e planimetria catastale", "eventuali titoli edilizi precedenti (licenze, concessioni, condoni)", "dati dell'impresa (DURC) se già scelta", "foto dello stato attuale"],
      passi: ["Verificare la conformità urbanistica e catastale dello stato attuale", "Rilievo e foto dello stato di fatto", "Elaborati grafici: stato di fatto, progetto, sovrapposizione", "Relazione tecnica asseverata", "Verificare se servono notifica preliminare ASL e nomina CSE", "Valutare le detrazioni fiscali applicabili e i requisiti (bonifici, CILA prima dei lavori)", "Trasmissione al SUE del Comune e ricevuta", "A fine lavori: comunicazione di fine lavori e variazione catastale se serve"] },
    { id: "scia", ic: "🏗️", nome: "SCIA edilizia", tit: "SCIA", fig: "geometra", team: ["ingegnere", "commercialista"], ob: "Intervento avviato in regola con la SCIA, senza sospensioni dal Comune.",
      doc: ["documento d'identità e codice fiscale", "titolo di proprietà", "visura e planimetria catastale", "titoli edilizi precedenti", "dati dell'impresa e DURC", "foto dello stato attuale"],
      passi: ["Verificare conformità urbanistica, vincoli e zona del PUC", "Rilievo dello stato di fatto", "Elaborati grafici di progetto", "Relazione tecnica asseverata", "Verificare se serve il deposito sismico al Genio Civile", "Calcolo di eventuali oneri e diritti di segreteria", "Notifica preliminare e nomina CSE se servono", "Trasmissione al SUE e controllo dei 30 giorni", "Fine lavori, collaudo se serve e agibilità (SCA)"] },
    { id: "pdc", ic: "🏛️", nome: "Permesso di costruire", tit: "Permesso di costruire", fig: "architetto", team: ["ingegnere", "geologo", "geometra"], ob: "Permesso di costruire rilasciato nei tempi, senza richieste di integrazione evitabili.",
      doc: ["titolo di proprietà", "visure e mappa catastale", "titoli edilizi precedenti", "rilievo plano-altimetrico", "documentazione fotografica"],
      passi: ["Verifica di PUC, norme tecniche di attuazione e vincoli (paesaggistico, idrogeologico)", "Progetto architettonico e calcolo di volumi e superfici", "Relazione geologica", "Progetto strutturale e deposito o autorizzazione sismica", "Autorizzazione paesaggistica se c'è il vincolo", "Calcolo di oneri di urbanizzazione e costo di costruzione", "Presentazione al SUE e monitoraggio delle integrazioni", "Ritiro del permesso, inizio lavori e cartello di cantiere"] },
    { id: "sanatoria", ic: "⚖️", nome: "Sanatoria / condono", tit: "Sanatoria", fig: "geometra", team: ["avvocato", "ingegnere"], ob: "Immobile regolarizzato e vendibile, con la spesa più bassa possibile.",
      doc: ["titolo di proprietà", "tutti i titoli edilizi precedenti e le eventuali domande di condono", "visura e planimetria catastale storica", "foto aeree o prove della data dell'abuso", "eventuali verbali o ordinanze del Comune"],
      passi: ["Accesso agli atti in Comune per ricostruire la storia edilizia", "Confronto tra stato legittimo e stato di fatto: elenco delle difformità", "Datare le opere (foto aeree storiche nella mappa «Com'era»)", "Scegliere la strada: accertamento di conformità, tolleranze, sanzione o condono pendente", "Verificare vincoli paesaggistici e sismici", "Calcolare sanzioni e oblazioni", "Presentare la pratica e seguire il procedimento", "Aggiornare il catasto a sanatoria ottenuta"] },
    { id: "catasto", ic: "📐", nome: "Variazione catastale (DOCFA)", tit: "Variazione catastale", fig: "geometra", team: [], ob: "Planimetria e rendita catastale conformi allo stato reale.",
      doc: ["documento d'identità e codice fiscale", "visura e planimetria attuale", "titolo edilizio delle opere", "atto di provenienza"],
      passi: ["Rilievo dell'unità immobiliare", "Verificare la coerenza con il titolo edilizio", "Planimetria in DOCFA", "Calcolo della consistenza e proposta di classamento", "Invio telematico all'Agenzia delle Entrate – Territorio", "Controllo della ricevuta e della nuova visura"] },
    { id: "successione", ic: "📜", nome: "Successione e volture", tit: "Successione", fig: "commercialista", team: ["geometra", "notaio"], ob: "Successione presentata nei termini e volture catastali fatte, senza sanzioni.",
      doc: ["certificato di morte", "documenti e codici fiscali di tutti gli eredi", "eventuale testamento", "visure degli immobili", "estratti conto e saldi alla data del decesso", "atti di provenienza degli immobili"],
      passi: ["Ricostruire l'asse ereditario (immobili, conti, crediti, debiti)", "Verificare la presenza di testamento e quote degli eredi", "Controllare la conformità catastale degli immobili", "Calcolare imposte ipotecarie, catastali e di successione", "Dichiarazione di successione telematica (entro 12 mesi)", "Volture catastali automatiche: controllare l'esito", "Valutare agevolazioni prima casa per gli eredi"] },
    { id: "ape", ic: "⚡", nome: "APE (certificato energetico)", tit: "APE", fig: "energia", team: ["geometra"], ob: "APE valido per vendita o affitto, con consigli utili per migliorare la classe.",
      doc: ["visura e planimetria catastale", "libretto dell'impianto termico", "dati di infissi e isolamento se noti", "bollette se disponibili"],
      passi: ["Sopralluogo con rilievo di involucro e impianti", "Inserimento dei dati nel software di calcolo", "Calcolo della classe energetica", "Raccomandazioni di miglioramento con costi indicativi", "Trasmissione al catasto energetico regionale della Campania", "Consegna dell'APE al cliente"] },
    { id: "bonus", ic: "💶", nome: "Bonus casa (detrazioni)", tit: "Bonus casa", fig: "commercialista", team: ["geometra", "energia"], ob: "Il cliente ottiene la detrazione più alta che gli spetta, senza errori che la facciano perdere.",
      doc: ["dati catastali e titolo di possesso", "preventivi dei lavori", "dati dell'impresa", "redditi del cliente (capienza fiscale)"],
      passi: ["Verificare sul web le aliquote e le regole in vigore quest'anno", "Scegliere la detrazione giusta (ristrutturazione, ecobonus, sismabonus, bonus mobili…)", "Verificare il titolo edilizio necessario (CILA, SCIA o edilizia libera)", "Comunicazione ENEA se serve, entro 90 giorni dalla fine lavori", "Bonifici parlanti con la causale corretta", "Conservare fatture, ricevute e asseverazioni", "Promemoria per la dichiarazione dei redditi"] },
    { id: "agibilita", ic: "🏠", nome: "Agibilità (SCA)", tit: "Agibilità", fig: "geometra", team: ["ingegnere"], ob: "Segnalazione certificata di agibilità presentata e immobile pronto per essere abitato o venduto.",
      doc: ["titolo edilizio e varianti", "collaudo statico o certificato di idoneità", "dichiarazioni di conformità degli impianti", "variazione catastale", "APE"],
      passi: ["Verificare che i lavori corrispondano al titolo edilizio", "Raccogliere collaudo statico e conformità degli impianti", "Accatastamento o variazione catastale", "Attestazione di agibilità asseverata", "Presentare la SCA al SUE", "Consegna della documentazione al cliente"] },
    { id: "antincendio", ic: "🔥", nome: "SCIA antincendio", tit: "SCIA antincendio", fig: "antincendio", team: ["ingegnere"], ob: "Attività in regola con i Vigili del Fuoco, senza fermi o sanzioni.",
      doc: ["dati dell'attività e visura camerale", "planimetrie dei locali", "dichiarazioni di conformità degli impianti", "certificazioni dei materiali e delle porte"],
      passi: ["Individuare l'attività soggetta (DPR 151/2011) e la categoria A, B o C", "Valutazione del progetto se categoria B o C", "Progetto antincendio secondo il Codice di prevenzione incendi o la regola tecnica", "Asseverazione e certificazioni", "SCIA al Comando provinciale dei Vigili del Fuoco di Caserta", "Programmare il rinnovo periodico della conformità"] },
  ];
  window.MODELLI_PRATICA = MODELLI_PRATICA;
  function applicaModello(p, m) {
    if (!m) return p;
    p.modello = m.id; p.team = [...new Set([...(p.team || []), ...m.team.filter((x) => x !== p.fig && FIGURE.some((f) => f.id === x))])];
    p.compiti = m.passi.map((t, i) => ({ cr: Date.now() + i, fig: p.fig, t, q: "", ok: false }));
    p.note = `📋 Modello: ${m.nome}\nDocumenti da chiedere al cliente:\n${m.doc.map((d) => "- " + d).join("\n")}${p.note ? "\n\n" + p.note : ""}`;
    if (!p.obiettivo) p.obiettivo = { t: m.ob, da: "modello", d: Date.now() };
    return p;
  }
  function renderAgenda() {
    const oggiS = new Date().toISOString().slice(0, 10), L = [];
    PR.filter((p) => p.stato === "aperta").forEach((p) => (p.compiti || []).forEach((c, k) => { if (!c.ok) L.push({ p, c, k }); }));
    const conData = L.filter((x) => x.c.d).sort((a, b) => a.c.d.localeCompare(b.c.d)), senza = L.filter((x) => !x.c.d);
    const voce = ({ p, c }) => { const x = FIGURE.find((y) => y.id === c.fig) || { ic: "👤", nome: "Io" }, scad = c.d && c.d < oggiS; return `<button class="ass-faldone${scad ? " ass-scaduto" : ""}" data-ass-vaip="${p.id}"><span class="ass-ic">${c.d ? (scad ? "⚠️" : "📅") : "📌"}</span><span class="ass-ft"><b>${esc(c.t)}</b><small>${c.d ? new Date(c.d + "T12:00").toLocaleDateString("it-IT", { weekday: "short", day: "numeric", month: "short" }) + (c.h ? " ore " + c.h : "") + (scad ? " · SCADUTO" : "") + " · " : ""}${x.ic} ${esc(x.nome)} · 📁 ${esc(p.titolo)}</small></span></button>`; };
    const O = orariStudio(), GG = ["dom", "lun", "mar", "mer", "gio", "ven", "sab"];
    const orariH = `<div class="ass-docs"><b>🕘 Orari per gli appuntamenti</b><small class="ass-nota">Servono a «📅 Proponi gli orari al cliente».</small><div class="ass-kw">${[1, 2, 3, 4, 5, 6, 0].map((g) => `<label class="chip${O.giorni.includes(g) ? " on" : ""}"><input type="checkbox" data-giorno="${g}"${O.giorni.includes(g) ? " checked" : ""} hidden>${GG[g]}</label>`).join("")}</div><label class="ass-campo"><small>Fasce orarie (separate da virgola)</small><input id="ass-ore" value="${esc(O.ore.join(", "))}"></label></div>`;
    return calendarioMese(L) + (A.punto ? puntoSettimana(true) : `<button class="mini ass-si ass-propo" data-ass-punto>🗓️ Il punto della settimana</button>`) + orariH + `<div class="ass-st-top"><b>📅 Agenda dello studio</b></div>${conData.length ? conData.map(voce).join("") : `<div class="ass-vuoto"><p>Nessuna scadenza con data. Aggiungi udienze, depositi e appuntamenti nella scheda ✅ Compiti di ogni pratica: compariranno qui e in "Per te oggi".</p></div>`}${senza.length ? `<div class="ass-sub">Da fare senza data (${senza.length})</div>` + senza.map(voce).join("") : ""}`;
  }
  // 🗓️ CALENDARIO DEL MESE (v210, idea dalla vista calendario di AppFlowy): tutte le scadenze, gli appuntamenti e i sopralluoghi
  // delle pratiche aperte in una griglia del mese. Tocchi un giorno e vedi cosa c'è; frecce per cambiare mese.
  function calendarioMese(L) {
    const base = new Date(); base.setDate(1); base.setMonth(base.getMonth() + (A.calMese || 0));
    const an = base.getFullYear(), me = base.getMonth(), ymd2 = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const oggiS = ymd2(new Date()), perG = {};
    L.filter((x) => x.c.d).forEach((x) => (perG[x.c.d] = perG[x.c.d] || []).push(x));
    const primo = (new Date(an, me, 1).getDay() + 6) % 7, giorni = new Date(an, me + 1, 0).getDate(), celle = [];
    for (let i = 0; i < primo; i++) celle.push(`<span class="ass-cal-g vuoto"></span>`);
    for (let g = 1; g <= giorni; g++) {
      const k = ymd2(new Date(an, me, g)), X = perG[k] || [], sop = X.some((x) => /sopralluog/i.test(x.c.t)), scad = k < oggiS && X.length;
      celle.push(`<button class="ass-cal-g${k === oggiS ? " oggi" : ""}${A.calGiorno === k ? " scelto" : ""}${X.length ? " pieno" : ""}${scad ? " scaduto" : ""}" data-ass-calg="${k}" aria-label="${g}: ${X.length} impegni"><span>${g}</span>${X.length ? `<i>${X.length > 3 ? X.length : "•".repeat(X.length)}${sop ? "📍" : ""}</i>` : ""}</button>`);
    }
    const sel = A.calGiorno && A.calGiorno.slice(0, 7) === `${an}-${String(me + 1).padStart(2, "0")}` ? perG[A.calGiorno] || [] : null;
    const nomeM = base.toLocaleDateString("it-IT", { month: "long", year: "numeric" });
    const tot = Object.keys(perG).filter((k) => k.startsWith(`${an}-${String(me + 1).padStart(2, "0")}`)).reduce((n, k) => n + perG[k].length, 0);
    return `<div class="ass-cal"><div class="ass-cal-top"><button class="mini" data-ass-cal="-1" aria-label="Mese prima">‹</button><b>🗓️ ${esc(nomeM.charAt(0).toUpperCase() + nomeM.slice(1))}</b><small>${tot} impegni</small><button class="mini" data-ass-cal="1" aria-label="Mese dopo">›</button></div>
      <div class="ass-cal-sett">${["lun", "mar", "mer", "gio", "ven", "sab", "dom"].map((x) => `<span>${x}</span>`).join("")}</div><div class="ass-cal-griglia">${celle.join("")}</div>
      ${sel ? `<div class="ass-cal-gio"><b>${new Date(A.calGiorno + "T12:00").toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long" })}</b>${sel.length ? sel.map(({ p, c }) => `<button class="ass-comp ass-comp-b" data-ass-vaip="${p.id}"><span><b>${c.h ? c.h + " · " : ""}${esc(c.t)}</b><small>${esc(p.titolo)} · ${esc((FIGURE.find((y) => y.id === c.fig) || {}).nome || "Io")}</small></span></button>`).join("") : `<small class="ass-nota">Niente in questo giorno.</small>`}</div>` : ""}</div>`;
  }
  window.calendarioMese = calendarioMese;
  function renderIncassi() {
    const P = PR.filter((p) => p.comp && (numC(p.comp.patt) || (p.comp.inc || []).length || (p.comp.spese || []).length));
    const T = P.reduce((t, p) => { const k = contiPratica(p); t.patt += k.patt; t.inc += k.inc; t.resta += k.resta; t.sp += k.sp; return t; }, { patt: 0, inc: 0, resta: 0, sp: 0 });
    const perCli = {};
    P.forEach((p) => { const n = (cliente(p.cliente) || {}).nome || "Senza cliente", k = contiPratica(p); const x = (perCli[n] = perCli[n] || { inc: 0, resta: 0, n: 0 }); x.inc += k.inc; x.resta += k.resta; x.n++; });
    const PT = PR.filter((p) => minTempo(p) > 0).sort((a, b) => minTempo(b) - minTempo(a)), tar = numC(get("ass_tariffa", ""));
    const tempoH = PT.length ? `<div class="ass-docs"><b>⏱️ Tempo per pratica</b>${PT.slice(0, 15).map((p) => `<button class="ass-comp ass-comp-b" data-ass-vaip="${p.id}"><span><b>${esc(p.titolo)}</b><small>${(p.tempo || {}).on ? "⏱️ in corso · " : ""}${tar ? "valore " + eur(minTempo(p) / 60 * tar) : ""}</small></span><span>${fmtMin(minTempo(p))}</span></button>`).join("")}<small class="ass-nota">Totale ${fmtMin(PT.reduce((s, p) => s + minTempo(p), 0))}. La tariffa oraria si imposta in 👤 Dati di una pratica.</small></div>` : "";
    return tempoH + `<div class="ass-st-top"><b>💶 Compensi dello studio</b></div>
      <div class="ass-scheda ass-tot">${[["Pattuito", T.patt], ["Incassato", T.inc], ["Spese anticipate", T.sp]].map(([l, x]) => `<div><span>${l}</span><b>${eur(x)}</b></div>`).join("")}<div class="ass-totale"><span>Da incassare</span><b>${eur(T.resta)}</b></div></div>
      ${P.filter((p) => contiPratica(p).resta > 0).sort((a, b) => contiPratica(b).resta - contiPratica(a).resta).map((p) => { const k = contiPratica(p); return `<button class="ass-faldone" data-ass-vaip="${p.id}"><span class="ass-ic">💶</span><span class="ass-ft"><b>${esc(p.titolo)}</b><small>Da incassare ${eur(k.resta)} · incassato ${eur(k.inc)} di ${eur(k.patt)}</small></span></button>`; }).join("") || `<div class="ass-vuoto"><p>Nessun compenso da incassare. Registra compenso e incassi nella scheda 👤 Dati di ogni pratica.</p></div>`}
      ${Object.keys(perCli).length ? `<div class="ass-docs"><b>Per cliente</b>${Object.entries(perCli).sort((a, b) => b[1].inc - a[1].inc).map(([n, x]) => `<div class="ass-comp"><span><b>${esc(n)}</b><small>${x.n} pratiche · incassato ${eur(x.inc)}${x.resta ? " · da incassare " + eur(x.resta) : ""}</small></span></div>`).join("")}</div>` : ""}`;
  }
  function renderAccoglienza() {
    const ORD = ["Ingegneria", "Architettura", "Tecnico", "Legale", "Impresa", "Medicina del lavoro", "Fisco e lavoro", "Consulenza d'impresa", "Notaio"];
    const IC = { Ingegneria: "🏗️", Architettura: "🏛️", Tecnico: "📐", Legale: "⚖️", Impresa: "👷", "Medicina del lavoro": "🩺", "Fisco e lavoro": "🧮", "Consulenza d'impresa": "💼", Notaio: "✒️" };
    const aree = {}; FIGURE.forEach((x) => (aree[x.stanza || x.nome] = aree[x.stanza || x.nome] || []).push(x));
    const aperte = (id) => PR.filter((p) => p.stato === "aperta" && squadra(p).includes(id)).length;
    return `<div class="ass-studio"><div class="ass-nuova"><label class="ass-campo"><small>Di cosa hai bisogno? Si apre la pratica con il professionista giusto</small></label>${barraMsg("ass-acc-in", A.accTesto, "Presentati e di' cosa ti serve…")}</div>
      <small class="ass-nota">Tocca il microfono e presentati: nome, cosa ti serve e, se vuoi, codice fiscale, via, foglio e particella. Rileggi e invia, oppure scrivi. Se sei già in rubrica riprendo il tuo fascicolo. I dati restano sul telefono</small>
      ${(() => { const n = competenze().length; return n ? `<button class="ass-faldone" data-ass-impara><span class="ass-ic">🆕</span><span class="ass-ft"><b>Da imparare: ${n} novità</b><small>Nuove app, software e procedure per lo studio</small></span></button>` : ""; })()}
      ${renderScrivania()}
      <div class="ass-st-top"><b>Di cosa ti occupi oggi?</b></div>
      ${Object.entries(aree).sort((a, b) => ORD.indexOf(a[0]) - ORD.indexOf(b[0])).map(([ar, L]) => { const n = L.reduce((t, x) => t + aperte(x.id), 0);
        return `<div class="ass-area"><div class="ass-area-t"><span>${IC[ar] || "🚪"} ${esc(ar)}</span>${n ? `<small>${n} apert${n === 1 ? "a" : "e"}</small>` : ""}</div><div class="ass-comp-chips">${L.map((x) => (x.chips || [x.nome]).map((c) => `<button class="chip" data-ass-fig="${x.id}">${esc(c)}</button>`).join("")).join("")}</div></div>`; }).join("")}</div>`;
  }
  const PAROLE = {
    lavoro: ["assum", "licenzi", "busta paga", "buste paga", "dipendent", "operai", "unilav", "durc", "cassa edile", "tfr", "contratto di lavoro", "apprendist", "dimission"],
    medico: ["visita medica", "visite", "idoneit", "sorveglianza sanitaria", "medico competente", "alcol", "droghe"],
    sicurezza: ["ponteggi", "sicurezza", "pos ", "psc", "dpi", "formazione", "rspp", "dvr", "coordinatore", "infortun", "patente a crediti", "linea vita"],
    caf: ["successione", "eredit", "decesso", "è morto", "morta", "730", "isee", "imu", "dichiarazione dei redditi", "colf", "badante", "assegno unico", "pension", "cedolare"],
    notaio: ["rogito", "compravend", "successione", "donazione", "atto di mutuo", "preliminare", "atto notarile", "eredit"],
    geometra: ["cortile", "fognatur", "allaccio", "recinzion", "ristruttur", "pratica edilizia", "permesso di costruire", "voltura", "catasto", "docfa", "pregeo", "cila", "scia", "sanatoria", "frazionament", "rilievo", "accatastament", "planimetria", "salva casa", "difformit"],
    ingegnere: ["struttur", "sismic", "collaudo", "calcolo", "antincendio", "vigili del fuoco", "acustic", "ape ", "legge 10", "genio civile", "crepe", "solaio", "fondazion"],
    architetto: ["paesaggistic", "vincol", "restauro", "progett", "soprintendenza", "interni", "facciata", "centro storico"],
    avvocato: ["causa", "ricorso", "diffida", "decreto ingiuntivo", "condomin", "tar ", "abuso", "risarciment", "sfratto", "non paga", "contestazione", "denuncia"],
    commercialista: ["iva", "fattur", "forfettari", "bilancio", "societ", "tasse", "bonus", "superbonus", "f24", "partita iva", "detrazion"],
    costruttore: ["preventiv", "sal ", "subappalt", "gara", "impresa", "offerta", "fornitor", "computo"],
    privacy: ["privacy", "gdpr", "telecamer", "videosorveglianza", "dati personali", "cookie", "data breach"],
    qualita: ["iso ", "iso 9001", "soa", "certificazione", "qualit"],
    ambiente: ["fognatur", "rifiut", "rentri", "terre e rocce", "amianto", "scarich", "emission", "rumore", "bonifica"],
    broker: ["polizz", "assicura", "fideiussion", "sinistr", "decennale", "cauzion"],
    patrimonio: ["da investire", "investire i ", "investire dei", "investire 1", "investire 2", "investire 3", "investire 5", "investire qualche", "dove investo", "come investo", "investimento finanziario", "investimenti finanziari", "investire in borsa", "investire in btp", "risparmi ", "risparmi,", "risparmi?", "risparmi.", "far fruttare", "fruttare", "soldi da parte", "soldi fermi", "btp", "bot ", "titoli di stato", "conto deposito", "buoni fruttiferi", "buoni postali", "libretto postale", "etf", "fondi comuni", "fondo comune", "azioni in borsa", "comprare azioni", "obbligazion", "borsa", "rendimento netto", "quanto rende", "rendono", "piano di accumulo", "fondo pensione", "previdenza complementare", "pensione integrativa", "mio patrimonio", "suo patrimonio", "patrimonio di famiglia", "liquidit", "inflazion", "polizza vita", "unit linked", "criptovalut", "bitcoin", "gestione patrimoniale", "portafoglio", "consulente finanziario", "promotore finanziario", "lingott"],
    mutui: ["mutuo", "mutui", "surroga", "rinegozia", "spread", "euribor", "taeg", "tasso fisso", "tasso variabile", " rata", "la rata", "prestito", "finanziamento per", "cessione del quinto", "consap", "fondo prima casa", "crif", "centrale rischi", "leasing"],
    immobiliare: ["vendere casa", "vendere l'appartamento", "comprare casa", "acquistare casa", "affittare", "affitto", "inquilin", "proposta d'acquisto", "caparra", "provvigion", "agenzia immobiliare", "annuncio", "affitti brevi", "b&b", "prezzo al metro", "quanto posso chiedere"],
    azienda: ["aprire un'attività", "aprire una ditta", "aprire un negozio", "aprire un bar", "nuova impresa", "startup", "start up", "business plan", "controllo di gestione", "margini", "fatturato", "flusso di cassa", "costi dell'azienda", "costi della mia impresa", "organizzare l'azienda", "vendite", "esportare", "crisi d'impresa", "haccp", "antiriciclaggio", "ateco", "suap", "ispezion"],
    finanza: ["bando", "bandi", "incentiv", "fondo perduto", "credito d'imposta", "finanziament", "zes", "agevolazion"],
    geologo: ["geolog", "frana", "frane", "dissesto", "smottament", "vincolo idrogeologico", "pai ", "sondagg", "indagini geo", "masw", "microzonazione", "categoria di sottosuolo", "falda", "pozzo", "sorgent", "liquefazion", "cedimento del terreno", "voragin"],
    agronomo: ["agricol", "agronom", "fondo rustico", "terreno agricolo", "uliv", "vigna", "bosco", "taglio alberi", "albero", "psr", "csr", "iap", "coltivator", "serra"],
    energia: ["comunità energetic", "cer ", "fotovoltaic", "pannelli solari", "bollett", "conto termico", "diagnosi energetic", "autoconsumo", "pompa di calore", "accumulo"],
    condominio: ["condomin", "assemblea", "millesim", "amministratore", "parti comuni", "lastrico", "facciata condominiale"],
    acustica: ["rumore", "acustic", "decibel", "isolamento acustico", "impatto acustico", "vicino rumoroso"],
    archeologo: ["archeolog", "reperti", "soprintendenza archeolog", "scavo in centro storico", "ritrovament", "ruderi", "pompei"],
    antincendio: ["antincendio", "vigili del fuoco", "cpi", "scia antincendio", "estintor", "idranti", "carico di incendio", "uscite di emergenza"],
    digitale: ["spid", "pec", "firma digitale", "fattura elettronica", "backup", "password", "virus", "hacker", "computer", "conservazione digitale", "inad"],
    valutatore: ["quanto vale", "valutazione", "stima per la banca", "perizia bancaria", "asta", "valore di mercato", "omi"],
    perito: ["perizia", "ctu", "stima", "impianto elettrico", "conformit", "dichiarazione di conformit"],
  };
  function smista(testo) {
    const parole = testo.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(/[^a-z0-9]+/).filter((w) => w.length > 3 && !STOP.has(w));
    const low = " " + testo.toLowerCase() + " ";
    const pt = FIGURE.map((x) => { const tx = (x.ruolo + " " + (x.comp || "") + " " + x.nome).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); return { id: x.id, s: parole.reduce((a, w) => a + (tx.includes(w.slice(0, Math.max(5, w.length - 2))) ? 1 : 0), 0) * 0.3 + (PAROLE[x.id] || []).reduce((a, k) => a + (low.includes(k) ? 5 : 0), 0) }; }).sort((a, b) => b.s - a.s);
    const best = pt[0].s ? pt[0].id : "ingegnere", team = pt[1].s && pt[1].s >= pt[0].s * 0.7 ? [pt[1].id] : [];
    // v225: «certo» = almeno una parola del mestiere (5 punti). Prima, se nessuna parola corrispondeva, rispondeva sempre l'ingegnere
    // (così «dove investo 10.000 euro?» finiva all'ingegnere): ora in quel caso decide la segreteria con l'IA (sceltaTecnicoIA).
    const punti = {}; pt.forEach((x) => { punti[x.id] = x.s; });
    return { fig: best, team, certo: pt[0].s >= 5, punti };
  }
  // 🧭 v225: quando le parole non bastano, la segreteria chiede a un'IA quale tecnico è del settore giusto (una sola parola, max 7 s)
  async function sceltaTecnicoIA(testo, pid) {
    if (!haIA()) return null;
    const elenco = FIGURE.map((x) => `${x.id} = ${x.nome}: ${String(x.ruolo).slice(0, 140)}`).join("\n");
    try {
      const r = await Promise.race([rispondi(`RICHIESTA:\n${pid ? maschera(testo, pid) : testo}`.slice(0, 1500), { senzaStoria: true, senzaAnagrafica: true,
        sistema: `Sei la segreteria di uno studio multidisciplinare. Scegli il professionista del SETTORE GIUSTO per rispondere alla richiesta: guarda di cosa parla davvero (soldi da investire o risparmi = consulente finanziario; tasse = commercialista; casa da sistemare = geometra; e così via), non chi l'ha scritta. Rispondi SOLO con l'id, una parola, scelto da questo elenco:\n${elenco}` }),
        new Promise((_, no) => setTimeout(() => no(new Error("tempo")), 7000))]);
      const id = String((r && r.testo) || "").toLowerCase().match(/[a-z_]+/g) || [];
      return id.map((w) => FIGURE.find((x) => x.id === w)).find(Boolean)?.id || null;
    } catch { return null; }
  }
  // 🧭 v225: in una pratica già aperta, una domanda di un ALTRO settore va al tecnico di quel settore (prima rispondeva sempre il titolare della pratica)
  function tecnicoPerDomanda(testo, figAttuale) {
    const sm = smista(testo); if (!sm.certo || sm.fig === figAttuale) return null;
    const mio = sm.punti[figAttuale] || 0;
    return mio < 5 && sm.punti[sm.fig] >= mio * 2 ? sm.fig : null;
  }
  // la "stanza" del professionista: cosa sa usare, cosa è appena uscito nella sua materia, cosa sta imparando, i suoi documenti e strumenti
  function pannelloFigura(f) {
    const N = notizieFiguraLarga(f, 5), imp = competenze().filter((c) => c.fig === f.id), mods = Object.entries(MOD()).filter(([k, m]) => (m.per || []).includes(f.id) && m.sez).sort((a, b) => ((b[1].per[0] === f.id) - (a[1].per[0] === f.id))), cs = (((window.CALCOLI || {}).CALC) || []).filter((c) => c.per.includes(f.id)).sort((a, b) => ((b.per[0] === f.id) - (a.per[0] === f.id)));
    return `<details class="ass-stanza"${A.stanzaAperta ? " open" : ""}><summary data-ass-stanza>${f.ic} <b>La stanza di ${esc(f.nome)}</b> <small>${N.length} novità recenti · ${mods.length} documenti · ${cs.length} strumenti${imp.length ? ` · 🆕 ${imp.length} da imparare` : ""}</small></summary>
      ${(() => { const S = schedaDi(f); return S.missione ? `<div class="ass-st-sez ass-scheda"><b>🪪 Scheda professionale</b><p><b>Missione.</b> ${esc(S.missione)}</p>${S.consegna.length ? `<p><b>Cosa ti consegna.</b> ${S.consegna.map(esc).join(" · ")}</p>` : ""}<p><b>Regole che non viola mai.</b></p><ul>${S.regole.map((r) => `<li>${esc(r)}</li>`).join("")}</ul><p><b>Lavoro fatto bene quando:</b> ${esc(S.misura)}.</p><p><b>Stile.</b> ${esc(S.stile)}</p></div>` : ""; })()}
      <div class="ass-st-sez ass-istrp"><b>✍️ Le tue istruzioni</b><small class="ass-nota">Regole tue che seguirà sempre, es. «usa il prezzario Campania 2026», «tono formale con il Comune».</small><textarea id="ass-istrp-${f.id}" rows="3" placeholder="Per ${esc(f.nome)}…">${esc(istrPers()[f.id] || "")}</textarea><textarea id="ass-istrp-_studio" rows="2" placeholder="Per tutto lo Studio (valgono per tutti i professionisti)…">${esc(istrPers()._studio || "")}</textarea><button class="mini ass-si" data-ass-istrsalva="${f.id}">💾 Salva le istruzioni</button></div>
      ${(() => { const F = FONTI[f.id] || [], St = studioDi(f.id).slice().reverse(), q = get("ass_studio_set", {})[f.id]; return `<div class="ass-st-sez"><b>📚 Il suo studio di ogni giorno</b><small class="ass-nota">Studia tutte le novità del settore su: ${F.map((x) => `<a href="https://${esc(x[1])}" target="_blank" rel="noopener">${esc(x[0])}</a>`).join(" · ") || "siti ufficiali"}. ${q ? "Ultimo studio: " + new Date(q).toLocaleString("it-IT", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "Non ha ancora studiato."}</small>${St.map((x) => `<div class="ass-comp"><span><b>${esc(x.t)}</b><small>${esc(x.g || "")}${x.fonte ? " · " + esc(x.fonte) : ""}${x.link ? ` · <a href="${esc(x.link)}" target="_blank" rel="noopener">fonte</a>` : ""}</small></span></div>`).join("")}${(() => { const h = get("ass_studio_set_h24", null); return h && h24Attivo() ? `<small class="ass-nota">☁️ Ufficio H24: ${h.ultimo ? "ultimo giro di studio " + new Date(h.ultimo).toLocaleString("it-IT", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "non ha ancora studiato"}${h.errore ? ` · ⚠️ ultimo problema: ${esc(h.errore)}` : ""}</small>` : ""; })()}<button class="mini ass-si" data-ass-studiaset="${f.id}"${(A.studioSet || {})[f.id] ? " disabled" : ""}>${(A.studioSet || {})[f.id] ? "⏳ Sta studiando…" : "📚 Fallo studiare adesso"}</button></div>`; })()}
      <div class="ass-st-sez"><b>📰 Novità della sua materia</b>${N.length ? N.map((n) => `<a class="ass-st-news" data-anews="${esc(n.id)}">${n.tipo === "video" ? "🎬 " : ""}${esc(n.titolo.slice(0, 110))}<small>${esc(n.fonte_nome || "")} · ${dataB(Date.parse(n.pubblicata || n.visto))}</small></a>`).join("") : `<small class="ass-nota">Nessuna novità negli ultimi mesi: le fonti della materia sono seguite ogni 20 minuti.</small>`}</div>
      ${(() => { const Vd = videoFigura(f); return Vd.length ? `<div class="ass-st-sez"><b>🎬 Video per imparare</b><small class="ass-nota">Tutorial dei software e webinar ufficiali della sua materia.</small>${Vd.map((n) => `<a class="ass-st-news" data-anews="${esc(n.id)}">🎬 ${esc(n.titolo.slice(0, 110))}<small>${esc(n.fonte_nome || "")} · ${dataB(Date.parse(n.pubblicata || n.visto))}</small></a>`).join("")}</div>` : ""; })()}
      ${imp.length ? `<div class="ass-st-sez"><b>🆕 Sta imparando</b>${imp.slice(0, 4).map((c) => `<small class="ass-st-imp">• ${esc(c.t)}</small>`).join("")}<button class="mini" data-ass-impara>Vedi «Da imparare»</button></div>` : ""}
      <div class="ass-st-sez"><b>💻 Software e portali che usa</b><div class="ass-st-chips">${(SOFTWARE[f.id] || []).map((x) => `<span>${esc(x)}</span>`).join("")}</div></div>
      <div class="ass-st-sez"><b>📄 Documenti</b> <small>(tocca per iniziare una pratica da quel documento)</small><div class="ass-st-chips">${mods.map(([k, m]) => `<button class="chip" data-ass-damod="${k}">${m.ic || "📄"} ${esc(m.nome)}</button>`).join("")}</div></div>
      <div class="ass-st-sez"><b>🧮 Strumenti</b><div class="ass-st-chips">${cs.map((c) => `<button class="chip" data-ass-vcalc="${c.id}">${c.ic} ${esc(c.nome)}</button>`).join("")}</div></div>
    </details>`;
  }
  // collegamenti di un messaggio: documenti e strumenti dello stesso argomento, da aprire con un tocco
  function collegati(m, p) {
    const sq = squadra(p), testo = normQ(m.t || ""), parole = (nome) => normQ(nome).split(/[^a-z0-9]+/).filter((w) => w.length > 4 && !/^(della|delle|degli|dello|nella|sulla|verifica|calcolo|scheda|relazione|richiesta|istanza|piano|quanto|costruire)$/.test(w));
    const punta = (nome) => parole(nome).reduce((s, w) => s + (testo.includes(w.slice(0, Math.max(5, w.length - 2))) ? 1 : 0), 0);
    const mods = Object.entries(MOD()).filter(([k, mm]) => mm.sez && (mm.per || []).some((x) => sq.includes(x))).map(([k, mm]) => [punta(mm.nome) + (m.req && m.req.mid === k ? 3 : 0), k, mm]).filter((x) => x[0] > 0).sort((a, b) => b[0] - a[0]).slice(0, 2);
    const fatti = new Set((m.calc || []).map((c) => c.id)), cs = (((window.CALCOLI || {}).CALC) || []).filter((c) => !fatti.has(c.id) && c.per.some((x) => sq.includes(x))).map((c) => [punta(c.nome), c]).filter((x) => x[0] > 0).sort((a, b) => b[0] - a[0]).slice(0, 2);
    if (!mods.length && !cs.length) return "";
    return `<div class="ass-coll"><small>🔗 Collegati</small>${mods.map(([, k, mm]) => `<button class="chip" data-ass-mod="${k}" data-ass-dachat>${mm.ic || "📄"} ${esc(mm.nome)}</button>`).join("")}${cs.map(([, c]) => `<button class="chip" data-ass-pcalc="${c.id}">${c.ic} ${esc(c.nome)}</button>`).join("")}</div>`;
  }
  // dalle notizie allo Studio: la domanda arriva al professionista giusto, pronta da inviare
  // 🕸️ per la mappa dei collegamenti (rete.js): apre una pratica nello Studio
  window.FIGURE_STUDIO = FIGURE.map((f) => ({ id: f.id, ic: f.ic, nome: f.nome }));
  window.apriPraticaStudio = (pid, tab) => { const p = pratica(pid); if (!p) return; azzeraSez(); A.aperta = p.id; A.fig = p.fig; put(K.fig, A.fig); A.ptab = tab || "chat"; A.scorri = true; if (window.vaiTab) window.vaiTab("studio"); aggiorna(); window.scrollTo(0, 0); };
  window.chiediAlloStudio = (id) => {
    const n = ((typeof state !== "undefined" && state.news) || []).find((x) => x.id === id); if (!n) return;
    const fi = FIGURE.find((x) => (n.prof || []).some((q) => x.prof.includes(q))) || FIGURE.find((x) => smista(n.titolo).fig === x.id) || FIGURE[0];
    const q = `Ho letto questa novità: «${n.titolo}» (${n.fonte_nome || "fonte"}, ${String(n.pubblicata || n.visto || "").slice(0, 10).split("-").reverse().join("/")}). Cosa cambia per lo studio e per i nostri clienti? Cosa dobbiamo fare e con quali strumenti?`;
    let p = PR.find((x) => x.stato === "aperta" && x.note === "Aperta da una notizia: " + (n.link || "") && n.link);
    if (!p) { p = { id: nuovoId(), fig: fi.id, team: [], cliente: "", titolo: "📰 " + n.titolo.slice(0, 70), note: "Aperta da una notizia: " + (n.link || ""), stato: "aperta", creata: Date.now(), agg: Date.now(), n: 0, ult: "", imm: {} }; PR.push(p); salvaLista(); }
    A.aperta = p.id; A.fig = p.fig; A.ptab = "chat"; A.modulo = null; A.acc = false; A.imparare = false; A.rubrica = false; A.calcoli = false; A.bozza = q; A.bozzaCache = { q, k: "news:" + (n.link || n.id) };
    if (window.vaiTab) window.vaiTab("studio"); aggiorna(); vaiUltimo();
  };
  // 🏠 v229 HOME: riassunto dello studio calcolato sul telefono (senza IA) per i riquadri della Home
  window.homeStudio = () => {
    const oggi = ymd(new Date()), tra7 = ymd(new Date(Date.now() + 7 * 864e5)), AP = PR.filter((p) => p.stato === "aperta" && !p.corso), C = [];
    AP.forEach((p) => (p.compiti || []).forEach((c) => { if (!c.ok && c.d) C.push({ pid: p.id, titolo: p.titolo, t: c.t, d: c.d, h: c.h || "" }); }));
    const ord = (a, b) => (a.d + a.h).localeCompare(b.d + b.h);
    const urg = AP.map((p) => ({ id: p.id, titolo: p.titolo, prio: p.prio || 3, fase: faseDi(p), agg: p.agg || 0, cliente: faseDi(p) === "cliente" })).sort((a, b) => a.prio - b.prio || b.agg - a.agg);
    return { aperte: AP.length, urgenti: urg.slice(0, 5), scadute: C.filter((x) => x.d < oggi).sort(ord), settimana: C.filter((x) => x.d >= oggi && x.d <= tra7).sort(ord), attesa: AP.filter((p) => faseDi(p) === "cliente").length, ferme: AP.filter((p) => p.n && Date.now() - (p.agg || 0) > 14 * 864e5).length, lavora: !!A.attesa };
  };
  // 🏠 v229 barra «chiedi o comanda» della Home: la domanda va SUBITO al tecnico giusto (smistamento senza IA), in una pratica «Domande al volo»
  // 📷 v230 scanner (scanner.js): il PDF entra nel Faldone come i file caricati a mano (escluso dalle IA finché non lo includi tu)
  window.salvaNelFaldone = async (pid, blob, nome) => { const p = pratica(pid); if (!p) throw new Error("pratica non trovata"); await addDoc({ id: nuovoId(), pid, nome, mime: blob.type || "application/pdf", size: blob.size, blob, creato: Date.now(), escluso: true, cat: "Altro" }); await caricaDocs(pid); aggiorna(); };
  // v246: dati di una pratica per il rapporto di zona
  window.praticaCompila = (t, id) => compila(t, id); // v418: per «Ascolta il punto» (legge sul telefono, mai online)
  window.praticaZona = (id) => { const p = pratica(id); return p ? { id: p.id, titolo: p.titolo, imm: p.imm || {}, luogo: p.luogo || null, vecchia: !!p.luogo && !luogoGiusto(p), ePunto: haPunto(p), appunti: (p.appunti || []).slice(-15) } : null; };
  window.aggiornaLuogoPratica = async (id) => { const p = pratica(id); return p ? aggiornaLuogo(p, true) : null; };
  window.DossierApi = { rispondi: (q, o) => rispondi(q, o), figure: () => FIGURE.map((f) => ({ id: f.id, ic: f.ic, nome: f.nome, ruolo: f.ruolo })), proponi: (t) => { const sm = smista(t), P = sm.punti || {}; return Object.keys(P).sort((a, b) => P[b] - P[a]).filter((k) => P[k] > 0).slice(0, 3); }, riservato: () => !!get("ass_riservato", false), haIA: () => haIA(), controlla: (t, o) => doppioControllo(t, o) };
  // v267: le richieste che i tecnici fanno al titolare («posso entrare?», «ho i dati per il documento…») da tutte le pratiche, per la coda «Azioni da approvare»
  window.richiesteTecnici = () => { const out = []; PR.filter((p) => !p.corso).forEach((p) => msgsDi(p.id).forEach((m, i) => { if (m && m.req && m.req.stato === "attesa" && !m.req.auto) out.push({ pid: p.id, titolo: p.titolo, i, fig: nomeFig(m.req.fig), tipo: m.req.tipo, testo: String(m.t || "").replace(/\s+/g, " ").slice(0, 220) }); })); return out; };
  window.rispondiRichiesta = async (pid, i, scelta) => { if (!["si", "no", "dopo"].includes(scelta)) return false; if (scelta === "si" && window.apriPraticaStudio) window.apriPraticaStudio(pid); await rispondiIngresso(pid, +i, scelta); return true; };
  // v267: compito scritto dal titolare con la barra della Home («aggiungi un compito alla pratica Rossi: …»); la data si capisce dal testo (domani, tra 3 giorni, 20/12…)
  // v334: sposta le date dei compiti SCADUTI di una pratica a «oggi + giorni» (solo dopo approvazione dal titolare)
  window.spostaCompitiPratica = (id, giorni) => { const q = pratica(id); if (!q) return 0; const oggiS = ymd(new Date()), nuova = ymd(new Date(Date.now() + Math.max(0, Math.min(60, +giorni || 3)) * 864e5)); let n = 0; (q.compiti || []).forEach((c) => { if (!c.ok && c.d && c.d < oggiS) { c.d = nuova; n++; } }); if (n) { salvaLista(); aggiorna(); } return n; };
  // v354: dalla Home — «Fatto» chiude i compiti con quel titolo nella pratica; «Rinvia» li porta a domani (o a +N giorni). Restituisce quanti ne ha toccati.
  window.compitoDaHome = (id, titolo, azione, giorni) => { const q = pratica(id); if (!q) return 0; const oggiS = ymd(new Date()), t = String(titolo || "").trim().toLowerCase(); let n = 0;
    (q.compiti || []).forEach((c) => { if (c.ok || String(c.t || "").trim().toLowerCase() !== t) return; if (azione === "fatto") { c.ok = true; n++; } else if (azione === "rinvia") { c.d = ymd(new Date(Date.now() + Math.max(1, Math.min(60, +giorni || 1)) * 864e5)); n++; } });
    if (n) { salvaLista(); aggiorna(); } return n; };
  window.aggiungiCompitoPratica = (id, t) => { const q = pratica(id); t = String(t || "").trim(); if (!q || !t) return null; const d = dataDaTesto(t); (q.compiti = q.compiti || []).push({ fig: q.fig, t: t.slice(0, 200), q: "", d: d ? ymd(d) : "", ok: false }); salvaLista(); aggiorna(); if (window.Eventi) window.Eventi.emit("pratica.compito", { testo: t.slice(0, 80) }); return { d: d ? ymd(d) : "" }; };
  window.aggiungiFattoPratica = (id, t) => { const q = pratica(id); if (!q || !t) return false; (q.fatti = q.fatti || []).push({ t: String(t).slice(0, 300), fig: "", d: Date.now() }); salvaLista(); aggiorna(); if (window.Eventi) window.Eventi.emit("pratica.fatto", { testo: String(t).slice(0, 80) }); return true; };
  window.praticheTutte = () => PR.filter((p) => !p.corso).sort((x, y) => (y.agg || 0) - (x.agg || 0)).map((p) => ({ id: p.id, titolo: p.titolo, fig: p.fig, team: p.team || [], stato: p.stato, obiettivo: p.obiettivo && p.obiettivo.t, compiti: (p.compiti || []).map((c) => ({ t: c.t, ok: !!c.ok, d: c.d || "" })), modello: p.modello, prio: p.prio || 2, creata: p.creata || 0, fase: p.stato !== "aperta" ? "chiusa" : p.fase || (p.n ? "corso" : "nuova"), faseD: p.faseD || p.agg || 0, rischi: ((p.funz && p.funz.rischi) || []).filter((r) => !r.ok).map((r) => ({ t: r.t, grav: r.grav })), verifiche: (p.verifiche || []).filter((v) => !v.ok).length }));
  window.praticheAperte = () => PR.filter((p) => p.stato === "aperta" && !p.corso).sort((a, b) => (b.agg || 0) - (a.agg || 0)).map((p) => ({ id: p.id, titolo: p.titolo }));
  window.apriIAStudio = (q) => { azzeraSez(); A.aperta = null; if (q === "telefono") { A.avvisi = true; A.impost = false; } else { A.okChiavi = ""; A.impost = true; } aggiorna(); };
  window.chiediAlVolo = (q) => {
    q = String(q || "").trim(); if (!q) return;
    const fi = FIGURE.find((x) => x.id === smista(q).fig) || FIGURE[0], tit = "💬 Domande al volo";
    let p = PR.find((x) => x.stato === "aperta" && x.titolo === tit);
    if (!p) { p = { id: nuovoId(), fig: fi.id, team: [], cliente: "", titolo: tit, titMan: true, note: "Aperta dalla Home: domande veloci senza cliente", stato: "aperta", creata: Date.now(), agg: Date.now(), n: 0, ult: "", imm: {}, prio: 3 }; PR.push(p); salvaLista(); }
    azzeraSez(); A.aperta = p.id; A.fig = fi.id; A.ptab = "chat"; A.modulo = null; A.bacheca = false;
    if (window.vaiTab) window.vaiTab("studio"); aggiorna(); vaiUltimo();
    invia(q, { pid: p.id, fig: fi.id });
  };
  // 🔎 v227: dalle Verifiche (verifiche.js) a una pratica con il tecnico giusto e la domanda già scritta (Francesco la manda lui)
  window.chiediVerifica = (titolo, q, fig) => {
    const fi = FIGURE.find((x) => x.id === fig) || FIGURE.find((x) => x.id === "azienda") || FIGURE[0], tit = String(titolo || "🔎 Verifica").slice(0, 80);
    let p = PR.find((x) => x.stato === "aperta" && x.titolo === tit && x.note === "Aperta dalle Verifiche");
    if (!p) { p = { id: nuovoId(), fig: fi.id, team: [], cliente: "", titolo: tit, note: "Aperta dalle Verifiche", stato: "aperta", creata: Date.now(), agg: Date.now(), n: 0, ult: "", imm: {} }; PR.push(p); salvaLista(); }
    A.aperta = p.id; A.fig = p.fig; A.ptab = "chat"; A.modulo = null; A.acc = false; A.imparare = false; A.rubrica = false; A.calcoli = false; A.bozza = q; A.bozzaCache = null; // verifiche sempre fresche, niente risposta in memoria
    if (window.vaiTab) window.vaiTab("studio"); aggiorna(); vaiUltimo();
  };
  window.riassumiVideo = (id) => {
    const n = ((typeof state !== "undefined" && state.news) || []).find((x) => x.id === id); if (!n || !/youtu/.test(n.link || "")) return;
    window.chiediAlloStudio(id); A.bozza = "";
    setTimeout(() => invia(`🎬 Riassumi il video: ${n.titolo.slice(0, 90)}`, { cache: "video:" + n.link, video: n.link, extra: "Guarda il VIDEO allegato e fai un RIASSUNTO per lo studio: 1) di cosa parla (2 righe); 2) i punti chiave in elenco, con il minuto indicativo (es. 03:20) quando lo sai; 3) cosa cambia per lo studio e per i clienti; 4) cosa fare adesso (azioni concrete, software o portali da usare). Se il video non è leggibile dillo, senza inventare." }), 50);
  };
  function renderStudio(f) {
    const mie = PR.filter((p) => A.tutte || squadra(p).includes(f.id)).sort((a, b) => b.agg - a.agg);
    const ap = mie.filter((p) => p.stato === "aperta"), ar = mie.filter((p) => p.stato !== "aperta");
    const vis = A.filtro === "aperta" ? ap : ar;
    let h = `<div class="ass-studio">${A.tutte ? "" : pannelloFigura(f)}<div class="ass-st-top"><b>${A.tutte ? "🏢 Studio associato" : `${f.ic} Pratiche con ${esc(f.nome)}`}</b><span><button class="mini" data-ass-corso>🎓 Fammi studiare</button> <button class="pop-btn" data-ass-nuovap>＋ Nuova pratica</button></span></div>`;
    if (A.nuovoCorso) h += `<div class="ass-nuova"><label class="ass-campo"><small>Cosa vuoi imparare?</small><input id="ass-corso-arg" type="text" placeholder="es. Salva Casa e tolleranze, computo con PriMus, CILA" autocomplete="off"></label><label class="ass-campo"><small>Chi ti fa da docente</small><select id="ass-corso-fig">${FIGURE.map((x) => `<option value="${x.id}"${x.id === f.id ? " selected" : ""}>${x.ic} ${esc(x.nome)}</option>`).join("")}</select></label><button class="pop-btn" data-ass-corso-via>🎓 Inizia il test d'ingresso</button><button class="mini" data-ass-corso-no>Annulla</button><small class="ass-nota">Prima capisce cosa sai già, poi ti fa un percorso a tappe con lezioni ed esercizi. Quello che impari resta salvato e ti avvisa se esce una novità.</small></div>`;
    if (A.nuova) h += `<div class="ass-nuova"><div class="ass-campo"><small>📋 Parti da un modello (facoltativo): checklist, documenti da chiedere e squadra già pronti</small><div class="ass-kw">${MODELLI_PRATICA.map((m) => `<button type="button" class="chip${A.nuovoModello === m.id ? " on" : ""}" data-ass-modp="${m.id}">${m.ic} ${esc(m.nome)}</button>`).join("")}</div></div><label class="ass-campo"><small>Nome della cartella</small><input id="ass-tit" type="text" placeholder="es. Rossi – CILA bagno" autocomplete="off" value="${esc(A.nuovoTit || "")}"></label>
      <label class="ass-campo"><small>Professionista titolare</small><select id="ass-tito">${FIGURE.map((x) => `<option value="${x.id}"${x.id === (A.nuovoTito || f.id) ? " selected" : ""}>${x.ic} ${esc(x.nome)}</option>`).join("")}</select></label>
      <div class="ass-campo"><small>Colleghi da coinvolgere subito (facoltativo)</small><div class="ass-check ass-check2">${FIGURE.map((x) => `<label><input type="checkbox" data-team="${x.id}"${(A.nuovoTeam || []).includes(x.id) ? " checked" : ""}> ${x.ic} ${esc(x.nome)}</label>`).join("")}</div></div>
      ${moduloCliente(A.nuovoCli || "")}
      ${A.nuovoCli === "nuovo" ? formCliente({}) : ""}
      <div class="ass-griglia"><b>🏠 Immobile / oggetto</b>${campi("i", I_CAMPI, A.tmpImm || {})}</div>
      <button class="pop-btn" data-ass-crea>Apri cartella</button><button class="mini" data-ass-annn>Annulla</button>
      <small class="ass-nota">Tutti i campi sono facoltativi. Nome, codice fiscale e indirizzi restano sul telefono: l'IA vede solo segnaposto, i documenti escono già compilati.</small></div>`;
    h += `<div class="ass-filt"><button class="chip${A.filtro === "aperta" ? " on" : ""}" data-ass-filt="aperta">📂 In corso <small>${ap.length}</small></button><button class="chip${A.filtro !== "aperta" ? " on" : ""}" data-ass-filt="arch">🗄️ Archiviate <small>${ar.length}</small></button></div>`;
    if (!vis.length) h += `<div class="ass-vuoto"><p>${A.filtro === "aperta" ? `Nessuna pratica in corso. Tocca <b>＋ Nuova pratica</b>: come in uno studio, ogni cliente o lavoro ha la sua cartella con tutta la conversazione.` : "Nessuna pratica archiviata."}</p></div>`;
    h += vis.map((p) => `<button class="ass-faldone" data-ass-apri="${p.id}"><span class="ass-ic">${p.stato === "aperta" ? "📁" : "🗄️"}</span><span class="ass-ft"><b>${esc(p.titolo)}${(p.nuoviAvvisi || 0) > 0 ? ` <span class="ass-opp-b" title="Il tecnico ti ha scritto una novità">📣 ${p.nuoviAvvisi}</span>` : ""}</b><small class="ass-team">${squadra(p).map((id) => (FIGURE.find((x) => x.id === id) || {}).ic).join(" ")}${(p.compiti || []).filter((c) => !c.ok).length ? ` · ✅ ${(p.compiti || []).filter((c) => !c.ok).length} compiti` : ""}</small>${cliente(p.cliente) ? `<small>👤 ${esc(cliente(p.cliente).nome)}${(p.imm || {}).comune ? " · 🏠 " + esc(p.imm.comune) : ""}</small>` : ""}<small>${esc((p.ult || "Nessuna domanda ancora").slice(0, 80))}</small><small>Aperta il ${dataB(p.creata)} · agg. ${dataB(p.agg)} · ${((q) => q === 1 ? "1 domanda" : q + " domande")(Math.floor((p.n || 0) / 2))}</small></span></button>`).join("");
    if (A.diz) h += pannelloDiz();
    if (A.avvisi) h += pannelloAvvisi();
    if (A.tec) h += `<div class="ass-nuova"><div class="ass-griglia"><b>🧑‍💼 I miei dati (compaiono come firmatario nei documenti)</b>${campi("t", T_CAMPI, tecnico())}</div><button class="pop-btn" data-ass-salvatec>Salva</button><button class="mini" data-ass-tec>Chiudi</button></div>`;
    h += `</div><div class="ass-az"><button class="mini" data-ass-tec>🧑‍💼 I miei dati</button><button class="mini" data-ass-diz>📖 Dizionario dettatura</button><button class="mini" data-ass-avvisi>🔔 Avvisi e agenti</button><button class="mini" data-ass-ufftog>${get("ass_ufficio", "si") === "si" ? "🗂️ Ufficio: lavora da solo" : "🗂️ Ufficio: aspetta"}</button><button class="mini" data-ass-ingtog>${ingressoAuto() ? "🚪 Colleghi: entrano da soli" : "🚪 Colleghi: chiedono di entrare"}</button><button class="mini" data-ass-export>💾 Copia di sicurezza</button><label class="mini ass-imp">📥 Ripristina<input type="file" accept=".json,application/json" id="ass-import" hidden></label><button class="mini" data-ass-imp>🔑 Chiavi IA</button></div>
      <p class="ass-nota">Le pratiche restano solo su questo telefono: fai ogni tanto una copia di sicurezza. Il nome della cartella non viene inviato all'IA; domande e dati della pratica sì, quindi niente codici fiscali o dati personali.</p>`;
    return h;
  }
  // ---------- calcoli dentro la conversazione: li fa il telefono, non l'IA ----------
  function elencoCalcoli(f) {
    const C = ((window.CALCOLI || {}).CALC || []).filter((c) => (c.per || []).includes(f.id));
    if (!C.length) return "";
    return `CALCOLI: per numeri precisi NON fare i conti a mente: aggiungi in fondo una riga CALCOLO: <id> | campo=valore; campo=valore (usa i dati della conversazione; i campi che non conosci lasciali fuori). L'app esegue il calcolo e mostra il risultato. Calcolatori: ${C.map((c) => `${c.id} (${c.nome}: ${c.campi.map((x) => x[0] + (Array.isArray(x[3]) ? "=[" + x[3].slice(0, 6).join("/") + "]" : "")).join(", ")})`).join("; ")}.`;
  }
  const pulito = (v) => String(v).replace(/[<>"&]/g, "").slice(0, 80);
  function eseguiCalcolo(id, args) {
    const c = ((window.CALCOLI || {}).CALC || []).find((x) => x.id === id); if (!c) return null;
    const v = {}; c.campi.forEach((x) => { v[x[0]] = x[2]; });
    // un pezzo senza "campo=" continua il valore precedente (es. strati "2 160; 8 280")
    String(args || "").split(/;/).reduce((acc, x) => { if (acc.length && !/^\s*[a-z0-9_]+\s*=/i.test(x)) acc[acc.length - 1] += ";" + x; else acc.push(x); return acc; }, []).forEach((kv) => { const m = /^\s*([a-z0-9_]+)\s*=\s*(.+?)\s*$/i.exec(kv); if (m && m[1] in v) { let val = pulito(m[2]); const def = c.campi.find((x) => x[0] === m[1]); if (Array.isArray(def[3])) val = def[3].find((o) => o.toLowerCase() === val.toLowerCase()) || def[3].find((o) => o.toLowerCase().includes(val.toLowerCase()) || val.toLowerCase().includes(o.toLowerCase().split(" ")[0])) || def[2]; v[m[1]] = val; } });
    try { return { id, nome: c.nome, ic: c.ic, html: c.calc(v), dati: c.campi.map((x) => `${x[1]}: ${v[x[0]]}`).join(" · ") }; } catch (e) { return null; }
  }
  // ---------- scadenze automatiche ----------
  const SCADENZE_MOD = {
    successione: [["data", 365, "Dichiarazione di successione (12 mesi dal decesso)"]],
    locazione: [["inizio", 30, "Registrazione del contratto di locazione (30 giorni)"]],
    tar: [["notifica", 60, "Ricorso al TAR (60 giorni dalla notifica)"], ["notifica", 120, "Ricorso straordinario al Capo dello Stato (120 giorni)"]],
    autotutela: [["notifica", 60, "Termine per il ricorso tributario (60 giorni: l'autotutela non lo sospende)"]],
    vizi: [["scoperta", 60, "Denuncia dei vizi all'impresa (60 giorni dalla scoperta)"], ["consegna", 730, "Azione per vizi (2 anni dalla consegna)"]],
    preliminare: [["rogito", -10, "Documenti pronti per il notaio (10 giorni prima del rogito)"]],
    assunzione: [["inizio", -1, "Comunicazione UniLav (entro il giorno prima dell'inizio)"]],
    idoneita: [["prossima", -15, "Prenotare la visita periodica"]],
    breach: [["data", 3, "Notifica al Garante entro 72 ore (se dovuta)"]],
    bando: [["scadenza", -7, "Domanda di bando pronta (una settimana prima della scadenza)"]],
    rendiconto: [["scadenza", -10, "Rendicontazione pronta (10 giorni prima)"]],
    sinistro: [["data", 3, "Denuncia del sinistro (3 giorni)"]],
    notifica: [["inizio", -1, "Notifica preliminare inviata prima dell'inizio lavori"]],
  };
  function aggiornaScadenze(p) {
    let nuove = 0; p.compiti = p.compiti || [];
    Object.entries(SCADENZE_MOD).forEach(([mid, regole]) => { const d = (p.moduli || {})[mid]; if (!d) return;
      regole.forEach(([k, gg, t]) => { const v = d[k]; if (!v || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return; const dt = new Date(v + "T09:00:00"); dt.setDate(dt.getDate() + gg); const iso = dt.toISOString().slice(0, 10), chiave = mid + ":" + k + ":" + gg;
        const g = p.compiti.find((c) => c.auto === chiave); if (g) { if (g.d !== iso) { g.d = iso; g.q = dataB(dt); } return; }
        p.compiti.push({ fig: MOD()[mid].per[0], t, q: "", d: iso, ok: false, auto: chiave }); nuove++; }); });
    return nuove;
  }
  // "entro quando" scritto a parole → data vera
  function dataDaTesto(q) {
    const x = String(q || "").toLowerCase(), oggi = new Date(); oggi.setHours(9, 0, 0, 0);
    let m = /(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})/.exec(x); if (m) { const y = +m[3] < 100 ? 2000 + +m[3] : +m[3]; return new Date(y, +m[2] - 1, +m[1], 9); }
    if (/stasera|oggi|subito|immediat/.test(x)) return oggi;
    if (/domani/.test(x)) { const d = new Date(oggi); d.setDate(d.getDate() + 1); return d; }
    m = /(\d+)\s*(giorn|settiman|mes)/.exec(x); if (m) { const d = new Date(oggi); if (m[2].startsWith("giorn")) d.setDate(d.getDate() + +m[1]); else if (m[2].startsWith("settiman")) d.setDate(d.getDate() + 7 * m[1]); else d.setMonth(d.getMonth() + +m[1]); return d; }
    if (/settimana/.test(x)) { const d = new Date(oggi); d.setDate(d.getDate() + 7); return d; }
    return null;
  }
  // promemoria nel calendario del telefono (file .ics con avviso)
  function scadenzeCliente(cid) { const L = []; PR.filter((p) => p.cliente === cid && p.stato !== "chiusa").forEach((p) => (p.compiti || []).forEach((c, i) => { if (!c.ok && c.d) L.push({ c, p, i }); })); return L.sort((a, b) => a.c.d.localeCompare(b.c.d)); }
  function scadenzarioCliente(cl) {
    if (!cl || !cl.id) return ""; const L = scadenzeCliente(cl.id); if (!L.length) return "";
    const oggi = new Date().toISOString().slice(0, 10);
    return `<div class="ass-docs"><b>📅 Scadenze di questo cliente (${L.length})</b>${L.map(({ c, p, i }) => `<div class="ass-doc${c.d < oggi ? " ass-scaduta" : ""}"><span><b>${new Date(c.d + "T12:00:00").toLocaleDateString("it-IT", { day: "numeric", month: "short", year: "numeric" })}</b> · ${esc(compila(c.t, p.id))}<small> · <a class="ass-lnk" data-ass-vaip="${p.id}">📁 ${esc(p.titolo || "")}</a>${c.d < oggi ? " · ⚠️ scaduta" : ""}</small></span><button class="mini" data-ass-ics="${i}" data-pid="${p.id}" aria-label="Aggiungi al calendario">📅</button></div>`).join("")}<button class="mini" data-ass-icscli="${cl.id}">📅 Metti tutte nel calendario</button></div>`;
  }
  function icsCompito(c, p) { icsEventi([[c, p]]); }
  function icsEventi(L) {
    const f2 = (x) => x.toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z", ev = [];
    L.forEach(([c, p]) => { const d = c.d ? new Date(c.d + "T" + (c.h || "09:00") + ":00") : dataDaTesto(c.q) || new Date(), f2 = (x) => x.toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z", fine = new Date(d.getTime() + 36e5);
    ev.push(...["BEGIN:VEVENT", "UID:" + nuovoId() + "@rassegna", "DTSTAMP:" + f2(new Date()), "DTSTART:" + f2(d), "DTEND:" + f2(fine), "SUMMARY:" + (c.t || "").replace(/[\n,;]/g, " "), "DESCRIPTION:" + ("Pratica: " + (p ? p.titolo : "")).replace(/[\n,;]/g, " "), "BEGIN:VALARM", "TRIGGER:-P1D", "ACTION:DISPLAY", "DESCRIPTION:Promemoria", "END:VALARM", "END:VEVENT"]); });
    const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Rassegna//Studio//IT", ...ev, "END:VCALENDAR"].join("\r\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" })); a.download = L.length > 1 ? "scadenze.ics" : "promemoria.ics"; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  // ---------- richiesta documenti al cliente (WhatsApp o email) ----------
  function messaggioDocumenti(p) {
    const cl = cliente(p.cliente) || {}, tec = tecnico(), voci = [];
    docInCorso(p).forEach((d) => { const G = (window.GUIDE || {})[d.mid]; if (G) G.doc.forEach((x) => { if (!voci.includes(x)) voci.push(x); }); });
    docInCorso(p).forEach((d) => { const m = MOD()[d.mid], dd = (p.moduli || {})[d.mid] || {}; campiMod(m).filter((f) => !f.da && f.tipo !== "tab" && f.tipo !== "rub" && (dd[f.k] === undefined || dd[f.k] === "")).slice(0, 6).forEach((f) => { const t = "Informazione: " + f.l.toLowerCase(); if (!voci.includes(t)) voci.push(t); }); });
    if (!voci.length) return "";
    return `Buongiorno${cl.nome ? " " + cl.nome.split(" ")[0] : ""},\nper la pratica "${p.titolo.replace((cl.nome || "") + " – ", "")}" mi servono:\n${voci.slice(0, 15).map((v) => "• " + v).join("\n")}\n\nPuò mandarmi foto o copie anche qui. Grazie,\n${tec.nome || ""}`.trim();
  }
  // ---------- stato della pratica: dove eravamo rimasti ----------
  function inSospeso(p) {
    const M = msgsDi(p.id), out = [];
    const rq = M.filter((m) => m.req && m.req.stato === "attesa"); if (rq.length) out.push(rq[rq.length - 1].req.tipo === "quadro" ? "Quadro finale da confermare" : `${nomeFig(rq[rq.length - 1].req.fig)} aspetta di entrare`);
    if (p.coll && p.coll.attiva && p.coll.coda.length) out.push(`Domanda in sospeso: ${p.coll.coda[0].q}`);
    const comp = (p.compiti || []).filter((c) => !c.ok); if (comp.length) out.push(`${comp.length} compit${comp.length === 1 ? "o" : "i"} da fare (prossimo: ${comp[0].t})`);
    const dop = M.flatMap((m) => (m.coinv || []).filter((c) => !c.fatto)).map((c) => nomeFig(c.id)); if (dop.length) out.push(`Da sentire più avanti: ${[...new Set(dop)].join(", ")}`);
    return out;
  }
  function docInCorso(p) { return [...new Set([...((p.coll || {}).modelli || []), ...Object.keys(p.moduli || {})])].filter((m) => MOD()[m]).map((m) => ({ mid: m, nome: MOD()[m].nome, pc: completezza(p, m) || "0%" })); }
  function statoPratica(p) {
    const fatti = (p.fatti || []).slice(-8), sosp = inSospeso(p), docs = docInCorso(p), M = msgsDi(p.id);
    if (!fatti.length && !sosp.length && !docs.length) return "";
    const fa = Date.now() - (p.agg || 0), aperta = fa > 30 * 6e4 || A.statoAperto === p.id;
    return `<details class="ass-stato"${aperta ? " open" : ""}><summary>📋 Stato della pratica${fa > 36e5 ? ` · ultima attività ${dataB(p.agg)}` : ""}</summary>
      ${sosp.length ? `<b>⏸️ Eravamo rimasti qui</b><ul>${sosp.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}
      ${fatti.length ? `<b>🧠 Cosa sappiamo</b><ul>${fatti.map((x) => `<li>${esc(compila(x.t, p.id))}</li>`).join("")}</ul>` : ""}
      ${docs.length ? `<b>📄 Documenti in preparazione</b><ul>${docs.map((d) => `<li>${esc(d.nome)} · compilato ${d.pc}</li>`).join("")}</ul>` : ""}
      <div class="ass-stato-az"><button class="mini" data-ass-richdoc="wa">💬 Chiedi i documenti (WhatsApp)</button><button class="mini" data-ass-richdoc="mail">✉️ Via email</button><button class="mini" data-ass-prev>💶 Preventivo e incarico</button></div>
      ${M.length ? `<small class="ass-nota">Continua a scrivere qui sotto: la pratica riparte da dove l'avevi lasciata.</small>` : ""}</details>`;
  }
  // ---------- scrivania: tutte le pratiche in sospeso, come sulla scrivania dello studio ----------
  function renderScrivania() {
    const L = PR.filter((p) => p.stato === "aperta" || (p.nuoviAvvisi || 0) > 0).sort((a, b) => ((b.nuoviAvvisi || 0) > 0) - ((a.nuoviAvvisi || 0) > 0) || (b.agg || 0) - (a.agg || 0)).slice(0, 8);
    if (!L.length) return "";
    return `<div class="ass-area"><div class="ass-area-t"><span>🗂️ Scrivania</span><small>${L.length} in corso</small></div>${haIA() && PR.some((p) => p.stato === "aperta" && !p.corso && !p.titMan && !p.titAuto) ? `<button class="mini ass-titoli" data-ass-titoli>🏷️ Titoli da progetto per le pratiche in corso</button>` : ""}${L.map((p) => { const f = FIGURE.find((x) => x.id === p.fig) || {}, s2 = inSospeso(p), d2 = docInCorso(p); return `<button class="ass-faldone" data-ass-apri="${p.id}"><span class="ass-ic">${f.ic || "📁"}</span><span class="ass-ft"><b>${esc(p.titolo)}${(p.nuoviAvvisi || 0) > 0 ? ` <span class="ass-opp-b">📣 ${p.nuoviAvvisi}</span>` : ""}</b><small>${esc(f.nome || "")} · ${dataB(p.agg || p.creata)}${d2.length ? " · " + esc(d2.map((x) => x.nome + " " + x.pc).join(", ")) : ""}</small>${s2.length ? `<small class="ass-sosp">⏸️ ${esc(s2[0])}</small>` : ""}</span></button>`; }).join("")}</div>`;
  }
  function renderPratica(f, p) {
    const M = msgs();
    { const ul = M.length ? M[M.length - 1].d || 0 : 0; if ((p.visto || 0) < ul) { p.visto = Date.now(); salvaLista(); } }
    let h = `<div class="ass-ph"><button class="mini" data-ass-studio>← Studio</button><b>📁 ${esc(p.titolo)}</b><button class="mini" data-ass-mappa title="Mappa catastale dell'immobile">🗺️</button><button class="mini" data-ass-frasi title="Frasi pronte per il cliente">💬</button><button class="mini ass-timer${(p.tempo || {}).on ? " on" : ""}" data-ass-timer title="Tempo dedicato alla pratica">${(p.tempo || {}).on ? "⏸ " : "⏱️ "}${fmtMin(minTempo(p))}</button></div>`;
    h += striscia(p);
    if (A.frasi) h += pannelloFrasi(p);
    if (A.orariP) h += pannelloOrari(p);
    { const cf = conflitti(p).filter((x) => !(p.confOk || []).includes(x.pid)); if (cf.length) h += `<div class="ass-gate ass-conf">⚖️ <b>Possibile conflitto di interessi.</b> ${esc((cliente(p.cliente) || {}).nome || "")} compare anche in: ${cf.map((x) => `<a data-ass-apri="${x.pid}">${esc(x.titolo)}${x.di ? " (cliente " + esc(x.di) + ")" : ""}</a>`).join(", ")}. Controlla che non sia la controparte. <button class="mini" data-ass-confok>Verificato, nessun conflitto</button></div>`; }
    const azioni = `      <div class="ass-az"><button class="mini" data-ass-rin>✏️ Rinomina</button><button class="mini" data-ass-titia>🏷️ Titolo automatico</button><button class="mini" data-ass-arch>${p.stato === "aperta" ? "🗄️ Archivia" : "📂 Riapri"}</button><button class="mini" data-ass-del>🗑️ Elimina</button></div>`;
    const pt = A.ptab || "chat", nD = (A.docs[p.id] || []).length;
    h += `<div class="ass-ptabs">${[["chat", "💬", "Chat"], ["compiti", "✅", "Compiti" + ((p.compiti || []).filter((c) => !c.ok).length ? " " + (p.compiti || []).filter((c) => !c.ok).length : "")], ["modelli", "🧾", "Modelli"], ["doc", "📁", "Faldone" + (nD ? " " + nD : "")], ["vantaggi", "💰", "Vantaggi" + ((p.vant || {}).nuovi ? " " + p.vant.nuovi : "")], ["attrezzi", "🧰", "Attrezzi"], ["dati", "👤", "Dati"]].map(([k, ic, l]) => `<button class="${k === pt ? "on" : ""}" data-ptab="${k}"><span>${ic}</span>${l}</button>`).join("")}</div>`;
    const cc = cliente(p.cliente);
    if (pt === "chat") h += statoPratica(p);
    if (pt === "chat" && (p.vant || {}).nuovi) h += `<button class="ass-fbar ass-vt-bar" data-ptab="vantaggi">💰 ${p.vant.nuovi === 1 ? "Un vantaggio nuovo" : p.vant.nuovi + " vantaggi nuovi"} per questa pratica: guarda</button>`;
    if (pt === "vantaggi") { h += pannelloVantaggi(p); if (p.vant && p.vant.nuovi) setTimeout(() => { const q = pratica(p.id); if (q && q.vant) { q.vant.nuovi = 0; salvaLista(); } }, 1500); }
    if (pt === "chat" && cc) h += `<div class="ass-scheda">👤 <b>${esc(cc.nome)}</b>${cc.cf ? " · " + esc(cc.cf) : ""}${residenza(cc) ? "<br><small>" + esc(residenza(cc)) + "</small>" : ""}${(p.imm || {}).indirizzo || (p.imm || {}).comune ? `<br><small>🏠 ${esc([(p.imm || {}).indirizzo, (p.imm || {}).comune].filter(Boolean).join(", "))}</small>` : ""}</div>`;
    if (pt === "dati") { const im = p.imm || {}; h += `<button class="mini ass-si ass-propo" data-ass-mappa>🗺️ ${im.foglio && im.particella ? `Vedi sulla mappa: foglio ${esc(im.foglio)} particella ${esc(im.particella)}` : "Trova l'immobile sulla mappa catastale"}</button>${im.coord && im.coord.length === 2 ? `<small class="ass-nota">📌 Posizione salvata${im.coordDa === "gps" ? " dal GPS sul posto" : ""}: ${esc(im.coord[0])}, ${esc(im.coord[1])} · <a href="https://www.google.com/maps/dir/?api=1&destination=${esc(im.coord[0])},${esc(im.coord[1])}" target="_blank" rel="noopener">🧭 Portami qui</a></small>` : ""}${im.omi ? `<small class="ass-nota">🏷️ Zona OMI ${esc(im.omi.zona)} ${esc(im.omi.nome || "")}${im.omi.q && im.omi.q[0] ? ` · ${esc(im.omi.q[0].tip)} ${esc(im.omi.q[0].stato.toLowerCase())}: ${esc(im.omi.q[0].vmin)}–${esc(im.omi.q[0].vmax)} €/m²` : ""}${im.supGrafica ? ` · superficie grafica ≈ ${esc(im.supGrafica)} m²` : ""}</small>` : ""}${renderCatasto(p)}${renderLuogo(p)}`; h += collegamenti(p) + renderCompensi(p); }
    if (pt === "dati") h += azioni + `<div class="ass-nuova">${moduloCliente(A.selCli !== undefined ? A.selCli : p.cliente || "")}
      ${((sel) => sel ? formCliente(sel === "nuovo" ? {} : cliente(sel)) + `<small class="ass-nota">Le modifiche valgono per tutte le pratiche di questo cliente (rubrica).</small>` : "")(A.selCli !== undefined ? A.selCli : p.cliente)}
      <div class="ass-griglia"><b>🏠 Immobile / oggetto</b>${campi("i", I_CAMPI, A.tmpImm || p.imm || {})}</div>
      <label class="ass-campo"><small>Note tecniche (inviate all'IA: niente dati personali)</small><textarea id="ass-note" rows="3" placeholder="es. appartamento 2° piano, zona B, costruito 1978, regime forfettario…">${esc(A.tmpNote !== undefined ? A.tmpNote : p.note || "")}</textarea></label>
      <button class="pop-btn" data-ass-salvadati>Salva</button></div>`;
    const D = A.docs[p.id];
    if (D === undefined) caricaDocs(p.id);
    const MM = Object.entries(MOD()).sort((a, b) => b[1].per.includes(f.id) - a[1].per.includes(f.id) || (a[0] === "incarico") - (b[0] === "incarico"));
    const bm = ([k, m]) => `<button class="ass-azb" data-ass-mod="${k}">${m.ic} ${esc(m.nome.split(" – ")[0])}${completezza(p, k) ? `<small> · ${completezza(p, k)}</small>` : ""}</button>`;
    const sqm = squadra(p), miei = MM.filter(([, m]) => m.per.some((x) => sqm.includes(x))), altri = [];
    if (pt === "modelli") h += `<div class="ass-docs"><b>🧾 Modelli guidati</b><div class="ass-azgrid">${miei.map(bm).join("")}</div><small class="ass-nota">Moduli precompilati con i dati della pratica: completi le informazioni e l'app produce il documento.</small></div>`;
    if (pt === "doc") h += renderFaldone(p);
    if (pt === "attrezzi") h += renderAttrezzi(p) + pannelloSquadra(p);
    if (pt === "modelli" && window.CALCOLI) h += `<details class="ass-azioni" id="ass-calcdet"${A.calcFocus ? " open" : ""}><summary>🧮 Calcolatori</summary>${window.CALCOLI.render(p.fig)}</details>`;
    if (pt === "modelli") h += `<details class="ass-azioni" open><summary>🧰 Strumenti: redigi o controlla</summary><div class="ass-quale"><input id="ass-quale-in" class="ass-cerca" placeholder="Cosa ti serve? es. sapere quanto paga di IMU una seconda casa" autocomplete="off"><button class="mini ass-si" data-ass-quale>🧭 Quale strumento?</button></div><button class="chip${get("ass_scaletta", true) ? " on" : ""}" data-ass-scaltog title="Prima dei documenti lunghi ti mostra l'indice da approvare">📑 Prima la scaletta: ${get("ass_scaletta", true) ? "sì" : "no"}</button><div class="ass-azgrid">${Object.entries(AZIONI).filter(([k]) => ["decidi", "insegna", "piano", "consegne", "lezioni", "ricerca", "decisioni", "sintesi"].includes(k) || (k === "diagnosi" && squadra(p).some((id) => ["geometra", "ingegnere", "architetto", "perito", "geologo", "costruttore", "condominio", "valutatore", "antincendio", "acustica", "energia"].includes(id))) || squadra(p).some((id) => (STRUMENTI[id] || Object.keys(AZIONI)).includes(k))).filter(([k]) => k !== "quale").map(([k, v]) => `<button class="ass-azb" data-ass-az="${k}">${v[0]}</button>`).join("")}</div><small class="ass-nota">Scrivi prima nel riquadro eventuali indicazioni (es. "per il Comune di Caserta, tono formale"), poi tocca lo strumento.</small></details>`;
    if (pt === "compiti") {
      const C = p.compiti || [], DE = p.decisioni || [], cur = DE.findIndex((d) => !d.ok);
      if (DE.length) h += `<div class="ass-docs ass-dec"><b>🗺️ Decisioni da prendere <small>${DE.filter((d) => d.ok).length}/${DE.length}</small></b>${DE.map((d, k) => { const x = FIGURE.find((y) => y.id === d.chi); return `<div class="ass-deci${d.ok ? " ok" : k === cur ? " ora" : ""}"><span class="ass-deci-n">${d.ok ? "✅" : k === cur ? "👉" : "🔒"}</span><span><b>${esc(d.t)}</b><small>Decide: ${x ? x.ic + " " + esc(x.nome) : "👤 il cliente"}${d.info ? " · Serve sapere: " + esc(d.info) : ""}${d.blocca && !d.ok ? " · Blocca: " + esc(d.blocca) : ""}</small>${d.ok ? `<small class="ass-deci-s">Scelta: ${esc(d.scelta || "decisa")}${d.perche ? " · Perché: " + esc(d.perche) : ""}${d.dd ? " · " + new Date(d.dd).toLocaleDateString("it-IT") : ""}</small>` : k === cur ? `<div class="ass-form"><button class="mini ass-si" data-ass-decparla="${k}">💬 Parliamone</button><input id="ass-dec-${k}" class="ass-cerca" placeholder="Cosa avete deciso?"><input id="ass-decp-${k}" class="ass-cerca" placeholder="Perché? (facoltativo, utile tra qualche mese)"><button class="mini" data-ass-decok="${k}">✅ Decisa</button></div>` : ""}</span></div>`; }).join("")}<small class="ass-nota">Una alla volta, nell'ordine: le decisioni prese finiscono nella memoria della pratica. Rifalle da 🧾 Modelli → 🗺️ Mappa delle decisioni.</small></div>`;
      h += `<label class="ass-campo ass-fase"><small>Fase della pratica</small><select id="ass-fase">${FASI.map(([id, n]) => `<option value="${id}"${faseDi(p) === id ? " selected" : ""}>${n}</option>`).join("")}</select></label>`;
      h += `<button class="mini ass-si ass-propo" data-ass-orari>📅 Proponi gli orari al cliente</button>`;
      h += pannelloVerifiche(p) + cronoprogramma(p);
      h += `<div class="ass-docs"><b>✅ Chi fa cosa</b>${C.length ? C.map((c, k) => { const x = FIGURE.find((y) => y.id === c.fig) || { ic: "👤", nome: "Io" }; return `<label class="ass-comp${c.ok ? " ok" : ""}"><input type="checkbox" data-comp="${k}"${c.ok ? " checked" : ""}><span><b>${esc(c.t)}</b><small>${x.ic} ${esc(x.nome)}${c.d ? " · 📅 " + new Date(c.d + "T12:00").toLocaleDateString("it-IT") : ""}${c.q ? " · " + esc(c.q) : ""}</small></span>${c.d && !c.ok ? `<button class="mini" data-ass-ics="${k}" title="Aggiungi al calendario">📅</button>` : ""}<button class="mini" data-compdel="${k}">✕</button></label>`; }).join("") : `<p class="ass-nota">Nessun compito. Nascono dalle riunioni oppure aggiungili tu.</p>`}
        <div class="ass-form"><input id="ass-comp-in" class="ass-cerca" placeholder="Nuovo compito o scadenza (es. udienza, deposito, visura)"><input id="ass-comp-data" type="date" class="ass-cerca"><select id="ass-comp-fig" class="ass-cerca"><option value="">Io</option>${squadra(p).map((id) => `<option value="${id}">${FIGURE.find((x) => x.id === id).nome}</option>`).join("")}</select><button class="pop-btn" data-compadd>Aggiungi</button></div></div>`;
      return h;
    }
    if (pt !== "chat") return h;
    h += `<div class="ass-chat">`;
    if (p.corso) h += pannelloCorso(p);
    { const cf = contaFaldone(p); if (cf.car || cf.prep || cf.C.length) h += `<button class="ass-fbar" data-ptab="doc">📁 Faldone: ${cf.car} caricat${cf.car === 1 ? "o" : "i"} · ${cf.prep} preparat${cf.prep === 1 ? "o" : "i"}${cf.C.length ? ` · ${cf.manca ? "❌ " + cf.manca + " manca" + (cf.manca === 1 ? "" : "no") : "✅ completo"}` : ""}</button>`; }
    if (!M.length) h += `<div class="ass-vuoto"><p>Cartella pronta. Scrivi la prima domanda su questa pratica: la conversazione resta salvata qui.</p>
      ${esempi(f).map((e) => `<button class="ass-es" data-ass-es="${esc(e)}">${esc(e)}</button>`).join("")}</div>`;
    M.forEach((m, i) => {
      if (inCoda(p.id, i)) return; // aspetta il suo turno: lo annuncia il lettore in alto
      const fm = FIGURE.find((x) => x.id === (m.fig || p.fig)) || f;
      if (m.r === "v" && (m.k === "ripreso" || m.k === "nota")) { h += `<div class="ass-verb">${m.k === "ripreso" ? "📂 " : ""}<b>${esc(m.t)}</b> <small>· ${dataB(m.d)}</small></div>`; return; }
      if (m.r === "v") { h += `<div class="ass-verb">📝 <b>Annotato</b> ${esc((m.t || []).join(", "))} <small>· salvato in rubrica e nei dati della pratica, solo sul telefono</small></div>`; return; }
      const corr = m.r === "u" && m.att && !m.coda && A.attesa && A.inPratica === p.id && A.chatCorrente && A.chatCorrente.uD === m.d; // in corso: sotto c'è «sta scrivendo…»
      if (m.r === "u") h += `<div class="ass-u${(m.nr || m.att) && !corr ? " ass-nr" : ""}" data-mi="${i}">${m.a && squadra(p).length > 1 ? `<small class="ass-a-dest">a ${fm && FIGURE.find((x) => x.id === m.a) ? FIGURE.find((x) => x.id === m.a).ic + " " + esc(FIGURE.find((x) => x.id === m.a).nome) : ""}</small>` : ""}${esc(m.t)}${m.doc ? `<small class="ass-d">📎 ${m.doc} doc.</small>` : ""}${m.d ? `<small class="ass-d">${dataB(m.d)}</small>` : ""}${m.r === "u" && (m.nr || m.att) && !corr ? `<small class="ass-nrb">${m.uff ? "🏢 L'ufficio sta finendo la risposta: arriva qui (e con una notifica) anche ad app chiusa." : m.coda ? "🕒 In coda: parte appena finisce il lavoro in corso." : m.att && A.attesa ? "⏳ Il tecnico ci sta lavorando…" : m.att ? "⏳ Messaggio salvato: riprendo la risposta…" : "⚠️ Nessuna IA ha risposto: il messaggio è salvato."}${m.nrp || m.uff || m.coda || (m.att && (A.attesa || Date.now() - (m.d || 0) < 120000)) ? "" : ` <button class="mini" data-ass-riprova="${i}">🔁 Riprova</button>`}</small>` : ""}</div>`;
      else {
        const tr = m.tr || { news: [], atti: [], bandi: [] };
        const usati = tr.news.filter((_, k) => m.t.includes(`[N${k + 1}]`));
        if (eDoc(m)) h += cardDoc(m, i, p, fm); else h += `<div class="ass-a${m.riu ? " ass-riu" : ""}${m.sintesi ? " ass-sint" : ""}" data-mi="${i}"><div class="ass-chi">${m.sintesi ? (m.voce ? esc(m.voce) : m.riu ? "🤝 Sintesi della riunione" : m.verbale ? "📝 Verbale della riunione" : `🧭 Quadro finale · ${esc((FIGURE.find((x) => x.id === m.fig) || {}).nome || "")}`) : `${fm.ic} ${esc(fm.nome)}`}${m.intervento ? ` <small>· 📣 ${esc(m.intervento)}</small>` : ""}${m.corsia ? ` <small>· ${m.corsia === "veloce" ? "⚡ risposta rapida" : "🔎 risposta approfondita"}</small>` : ""}${m.liv && LIVELLI[m.liv] ? ` <span class="ass-liv liv-${m.liv}">${LIVELLI[m.liv][0]} ${LIVELLI[m.liv][1]}</span>` : ""}${m.voce && !m.sintesi ? ` <small>· ${esc(m.voce)}</small>` : ""}${m.riu && !m.sintesi ? " <small>· in riunione</small>" : ""}</div>${notaVocale(m, i, p.id)}${md(compila(m.t, p.id, m.mid), tr)}${window.Finanza ? window.Finanza.sotto(m, p.id) : ""}${(m.calc || []).map((k) => `<div class="ass-calcres"><div class="ass-calcres-t">${k.ic || "🧮"} ${esc(k.nome)} <small>calcolato dal telefono</small></div>${k.html}<small class="ass-nota">Dati usati: ${esc(k.dati)}</small></div>`).join("")}
          ${usati.length ? `<div class="ass-fonti"><b>📰 Aggiornamenti usati</b>${usati.map((n) => `<a data-anews="${esc(n.id)}">${esc(n.titolo.slice(0, 90))}</a>`).join("")}</div>` : ""}
          ${(m.web || []).length ? `<div class="ass-fonti"><b>🌐 Dal web</b>${m.web.map((w) => `<a href="${esc(w.uri)}" target="_blank" rel="noopener">${esc((w.title || w.uri).slice(0, 80))}</a>`).join("")}</div>` : ""}
          ${(m.wf || []).length ? `<div class="ass-fonti"><b>🔎 Verificato sul web</b>${m.wf.map((w) => `<a href="${esc(w.u)}" target="_blank" rel="noopener">${esc(w.t || "fonte")}</a>`).join("")}</div>` : ""}
          ${ctrlHtml(m.ctrl, i)}
          ${schedaRisposta(m)}
          ${((nn) => nn.length ? `<div class="ass-fonti"><b>⚖️ Norme citate (testo ufficiale)</b>${nn.map((x) => `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.et)} su Normattiva</a>`).join("")}</div>` : "")(norme(m.t))}
          ${m.sintesi || m.k || m.dom || (m.t || "").length < 200 ? "" : collegati(m, p)}
          ${superato(p, m) ? `<div class="ass-drift">⚠️ <b>I dati della pratica sono cambiati dopo questo documento.</b> Rigeneralo prima di inviarlo.${m.mid || m.az ? ` <button class="mini ass-si" data-ass-rigen="${i}">🔄 Rigenera</button>` : ""}</div>` : ""}<div class="ass-piede"><small>${esc(m.mod || "")}</small><span>${m.req && m.req.stato === "attesa" && m.req.tipo === "doc" ? `<button class="mini ass-si" data-ass-req="${i}" data-scelta="si">✅ Preparalo</button> <button class="mini" data-ass-req="${i}" data-scelta="no">Non ora</button> ` : m.req && m.req.stato === "attesa" && m.req.auto ? `<small class="ass-reqok">⏳ in arrivo…</small> <button class="mini" data-ass-girostop>🤫 Basta colleghi</button> ` : m.req && m.req.stato === "attesa" ? (m.req.tipo === "quadro" ? `<button class="mini ass-si" data-ass-req="${i}" data-scelta="si">✅ Sì, fai il quadro</button> <button class="mini" data-ass-req="${i}" data-scelta="no">Non ora</button> ` : `<button class="mini ass-si" data-ass-req="${i}" data-scelta="si">✅ Entra</button> <button class="mini" data-ass-req="${i}" data-scelta="dopo">⏳ Più tardi</button> <button class="mini" data-ass-req="${i}" data-scelta="no">✖ Non serve</button> `) : m.req ? `<small class="ass-reqok">${({ si: m.req.tipo === "quadro" ? "✅ quadro richiesto" : m.req.tipo === "doc" ? "✅ preparato" : "✅ è entrato", dopo: "⏳ più tardi", no: "✖ non serve" })[m.req.stato] || ""}</small> ` : ""}${m.dom && i === msgs().length - 1 && ((pratica(A.aperta) || {}).coll || {}).attiva ? `<button class="mini" data-ass-salta>⏭️ Salta</button> <button class="mini" data-ass-bastadom>Basta domande</button> ` : ""}<button class="mini" data-ass-voce="${i}">${L && L.pid === A.aperta && L.mi === i ? (L.stato === "pausa" ? "▶️ Riprendi" : "⏸ Pausa") : "🔊 Ascolta"}</button> <button class="mini" data-ass-word="${i}">⬇️ Word</button> <button class="mini" data-ass-copia="${i}">Copia</button></span></div>${m.dom || (m.t || "").length < 160 ? "" : `<div class="ass-piede2">${eDoc(m) ? `<button class="mini" data-ass-pesce="${i}">🐟 Revisione a mente fresca</button>` : ""}<button class="mini" data-ass-semplice="${i}">🤔 Più semplice</button><button class="mini" data-ass-incompiti="${i}">📋 In compiti</button>${m.ctrl ? "" : `<button class="mini" data-ass-ctrl="${i}" title="Una seconda IA, diversa dalla prima, ricontrolla norme, importi e scadenze">🔍 Doppio controllo</button>`}</div>`}</div>`;
        if (m.apri) h += `<div class="ass-apri">${m.apri.map((x) => { const nm = x.tp === "modello" ? (MOD()[x.id] || {}).nome : x.tp === "calcolo" ? (((window.CALCOLI || {}).CALC || []).find((c) => c.id === x.id) || {}).nome : (AZIONI[x.id] || [])[0]; const ic = x.tp === "modello" ? ((MOD()[x.id] || {}).ic || "🧾") : x.tp === "calcolo" ? "🧮" : ""; return `<button class="ass-apri-b" ${x.tp === "modello" ? `data-ass-mod="${x.id}"` : x.tp === "calcolo" ? `data-ass-pcalc="${x.id}"` : `data-ass-az="${x.id}"`}><b>${ic} ${esc(nm || x.id)}</b>${x.pq ? `<small>${esc(x.pq)}</small>` : ""}</button>`; }).join("")}</div>`;
        if (m.scal && !m.scal.esito) h += `<div class="ass-scal">${A.modScal === i ? `<textarea id="ass-scaltxt" rows="12">${esc(m.t)}</textarea>` : ""}<div class="ass-vbtn"><button class="mini ass-si" data-ass-scalok="${i}">✅ ${A.modScal === i ? "Scrivilo con questa scaletta" : "Va bene, scrivilo"}</button>${A.modScal === i ? "" : `<button class="mini" data-ass-scalmod="${i}">✏️ Cambia la scaletta</button>`}<button class="mini" data-ass-scalno="${i}">✖ Lascia stare</button></div></div>`;
        else if (m.scal) h += `<small class="ass-reqok">${m.scal.esito === "ok" ? "✅ scaletta approvata: documento nel Faldone" : "✖ scaletta lasciata"}</small>`;
        // v206 REGOLA 2: sotto la risposta una riga per il vantaggio e i tasti «Chiedi anche a…»; parte solo quello che tocchi tu
        if (m.opp) { const svil = M.slice(i + 1).some((x) => x.r === "a" && /proposta dello studio/.test(x.intervento || "")); h += `<div class="ass-opp ass-opp-riga">💡 <span><b>Opportunità:</b> ${esc(m.opp)}</span>${svil ? " <small>· sviluppata qui sotto</small>" : A.attesa ? "" : ` <button class="mini ass-si" data-ass-oppsvil="${i}">👉 Sviluppala</button>`}</div>`; }
        { const CV = (m.coinv || []).map((c, k) => ({ c, k, fc: FIGURE.find((x) => x.id === c.id) })).filter((x) => x.fc), ora = CV.filter((x) => !x.c.fatto && !/^Più avanti/.test(x.c.m || "")), poi = CV.filter((x) => !x.c.fatto && /^Più avanti/.test(x.c.m || "")), fatti = CV.filter((x) => x.c.fatto);
          if (ora.length) h += `<div class="ass-anche"><small>Chiedi anche a</small>${ora.map((x) => `<button class="chip" data-ass-bussa="${i}:${x.k}" title="${esc(x.c.m || "")}">${x.fc.ic} ${esc(x.fc.nome)}</button>`).join("")}</div>`;
          if (poi.length) h += `<small class="ass-poi">⏳ Più avanti servirà: ${poi.map((x) => `${x.fc.ic} ${esc(x.fc.nome)} <i>(${esc(x.c.m.replace(/^Più avanti:\s*/, ""))})</i>`).join(" · ")}</small>`;
          if (fatti.length) h += `<small class="ass-poi">📣 Chiamat${fatti.length === 1 ? "o" : "i"}: ${fatti.map((x) => `${x.fc.ic} ${esc(x.fc.nome)}`).join(", ")}</small>`; }
      }
    });
    if (A.attesa && A.inPratica === p.id) { const fw = FIGURE.find((x) => x.id === A.figLav) || f; h += `<div class="ass-scrive"><span class="ass-scrive-t"><b>✍️ ${A.docInCorso ? `${esc(fw.nome)} prepara ${esc(A.docInCorso.replace(/^\S+\s/, ""))}` : `${esc(fw.nome)} sta scrivendo`}<i class="ass-puntini"><i></i><i></i><i></i></i></b>${A.passo || A.coda.length ? `<small>${esc(A.passo || "")}${A.coda.length ? `${A.passo ? " · " : ""}poi ${A.coda.length} in coda` : ""}</small>` : ""}</span><button class="mini" data-ass-stop aria-label="Ferma">■ Ferma</button></div>`; }
    if (A.errore) h += `<p class="ass-err">${esc(A.errore)}</p>`;
    const sq = squadra(p);
    h += `</div><div class="ass-parla"><small>Parla con</small><div class="ass-fig">${sq.map((id) => { const x = FIGURE.find((y) => y.id === id); return `<button class="chip${id === A.fig ? " on" : ""}" data-ass-parla="${id}">${x.ic} ${esc(nomeP(x))}</button>`; }).join("")}<button class="chip" data-ass-chiama>＋ Chiama un collega</button><button class="chip${entrano() ? " on" : ""}" data-ass-auto title="Sì = dopo la risposta i colleghi entrano da soli uno dopo l'altro. No = li chiami tu col tasto «Chiedi anche a»">🚪 Colleghi da soli: ${entrano() ? "sì" : "no"}</button><button class="chip" data-ass-colloquio title="Il professionista ti fa le domande per compilare i documenti">🗣️ Colloquio</button></div>
      ${A.chiama ? `<div class="ass-fig ass-chiama">${FIGURE.filter((x) => !sq.includes(x.id)).map((x) => `<button class="chip" data-ass-aggiungi="${x.id}">${x.ic} ${esc(x.nome)}</button>`).join("")}</div>` : ""}</div>
      ${V.conv ? `<button class="pop-btn ass-chiudiriu" data-ass-chiudiriu>📝 Fine riunione e verbale</button>` : ""}
      ${p.corso && !A.attesa ? `<div class="ass-fig ass-sicuro"><small>Quanto sei sicuro?</small><button class="chip" data-ass-sicuro="Sicuro">😎 Sicuro</button><button class="chip" data-ass-sicuro="Così così">🤔 Così così</button><button class="chip" data-ass-sicuro="Tiro a indovinare">🎲 Tiro a indovinare</button></div>` : ""}<div class="wa-dock">${pillLibere()}${barraMsg("ass-in", A.bozza, ((pratica(A.aperta) || {}).coll || {}).attiva ? "Rispondi alla domanda…" : "Scrivi un messaggio…")}</div>
      <div class="ass-azioni-sec"><button class="mini" data-ass-riunione ${A.attesa ? "disabled" : ""}>🤝 Riunione con i colleghi</button><button class="mini" data-ass-4voci ${A.attesa ? "disabled" : ""}>${window.Finanza && (window.Finanza.eFin(A.fig) || window.Finanza.eFin(p.fig)) ? "📈 Tavolo d'investimento" : "⚖️ Decisione a 4 voci"}</button>${window.Finanza && (window.Finanza.eFin(A.fig) || window.Finanza.eFin(p.fig)) ? `<button class="mini" data-finprof="${esc(p.id)}">🧭 Profilo del cliente</button>` : ""}</div>
      <p class="ass-nota">🤝 <b>Riunione</b>: scrivi il problema e lo esaminano insieme i colleghi utili, poi arriva una sintesi con chi fa cosa (usa 3-6 domande del piano gratuito). ⚖️ <b>Decisione a 4 voci</b>: per una scelta con più strade (es. CILA o SCIA, quale bonus) parlano chi è a favore, lo scettico, il pratico e chi cerca i rischi, ognuno senza sentire gli altri, poi arriva il consiglio finale (5 domande).</p>
      <label class="ass-prof"><input type="checkbox" id="ass-voce"${V.on ? " checked" : ""}><span>🔊 Risposte anche a voce (tocchi ▶ per ascoltarle)</span></label>${V.on ? `<label class="ass-prof"><input type="checkbox" id="ass-vauto"${get("ass_vauto", false) ? " checked" : ""}><span>▶ Fai partire la voce da sola</span></label>` : ""}
      ${pannelloVoce()}
      <label class="ass-prof"><input type="checkbox" id="ass-prof"${A.profondo ? " checked" : ""}><span>🧠 Ragionamento approfondito <small>(più lento, usa il modello migliore se disponibile)</small></span></label>
      <p class="ass-nota">Risposte generate dall'IA: utili come primo parere, controlla sempre la norma vigente prima di firmare o presentare.</p>`;
    return h;
  }
  function esempi(f) {
    return ({
      commercialista: ["Quali detrazioni valgono nel 2026 per una ristrutturazione di prima casa?", "Forfettario: limiti e cause di esclusione per un geometra"],
      caf: ["Quali documenti servono per l'ISEE 2026?", "Come si detraggono nel 730 le spese per la caldaia?"],
      geometra: ["Che pratica serve per aprire una finestra in Campania?", "Come si sana una piccola difformità con il Salva casa?"],
      ingegnere: ["Quando serve l'autorizzazione sismica al Genio Civile in Campania?", "Cosa devo depositare per un intervento locale su una muratura?"],
      architetto: ["Serve l'autorizzazione paesaggistica per il cappotto termico?", "Cambio di destinazione d'uso da ufficio ad abitazione: cosa serve?"],
      geologo: ["Il terreno è in zona di frana del PAI: posso costruire?", "Che indagini servono per una casa di due piani in zona sismica 2?"],
      agronomo: ["Posso costruire un deposito agricolo sul mio terreno?", "Quali fondi ci sono per un'azienda agricola giovane?"],
      energia: ["Conviene fare una comunità energetica con i vicini?", "Quanto produce un fotovoltaico da 6 kW in Campania?"],
      condominio: ["Che maggioranza serve per rifare la facciata?", "Come si ripartiscono le spese del tetto?"],
      acustica: ["Per aprire un bar serve la valutazione di impatto acustico?", "La casa nuova deve rispettare i requisiti acustici?"],
      archeologo: ["Devo scavare per le fondazioni in centro storico: serve l'archeologo?", "Ho trovato dei reperti durante lo scavo: cosa faccio?"],
      antincendio: ["La mia officina è attività soggetta ai Vigili del fuoco?", "Quando scade il rinnovo del certificato antincendio?"],
      digitale: ["Come faccio la firma digitale e la PEC per lo studio?", "Come proteggo i file dei clienti da virus e furti?"],
      valutatore: ["Quanto vale questo appartamento per la banca?", "Come si stima un immobile all'asta?"],
      perito: ["Come imposto una stima di un appartamento per una successione?", "Quando serve la dichiarazione di conformità dell'impianto elettrico?"],
      sicurezza: ["Quando è obbligatorio il PSC e il coordinatore?", "Patente a crediti: chi deve averla e come funziona?"],
      lavoro: ["Come assumo un operaio edile per 3 mesi?", "Cosa serve per avere il DURC regolare?"],
      avvocato: ["Il cliente non paga la parcella: quali passi posso fare?", "Ordinanza di demolizione: entro quanto si può fare ricorso?"],
      privacy: ["Posso mettere telecamere in cantiere?", "Cosa devo fare se perdo un PC con i dati dei clienti?"],
      qualita: ["Come ottengo l'attestazione SOA OG1 classifica II?", "Mi serve la ISO 9001 per partecipare alle gare?"],
      ambiente: ["Come gestisco i rifiuti di una demolizione con il RENTRI?", "Le terre di scavo posso riutilizzarle in cantiere?"],
      broker: ["Quali polizze servono a una piccola impresa edile?", "Quando è obbligatoria la decennale postuma?"],
      finanza: ["Ci sono bandi per comprare un escavatore in Campania?", "Come funziona il credito d'imposta ZES?"],
      patrimonio: ["Un cliente ha 10.000 euro da parte: dove conviene metterli?", "Meglio un BTP, un conto deposito o un ETF per 3 anni?"],
      mutui: ["Mutuo da 150.000 euro a 25 anni: meglio fisso o variabile oggi?", "Conviene la surroga del mutuo di un cliente?"],
      immobiliare: ["A quanto si vende un trilocale ad Aversa?", "Conviene affittare a lungo termine o con gli affitti brevi?"],
      azienda: ["Come apro un'attività di commercio in Campania?", "Come tengo sotto controllo i costi della mia impresa?"],
      medico: ["Quali visite servono a un muratore appena assunto?", "Ogni quanto va fatto il sopralluogo del medico competente?"],
      costruttore: ["Cosa mi serve per subappaltare parte dei lavori?", "Come preparo il SAL e la fattura con il bonus?"],
      notaio: ["Si può vendere una casa con una piccola difformità catastale?", "Quali imposte paga chi compra la prima casa da privato?"],
    })[f.id] || [];
  }
  function aggiorna() { controllaUscita(); if (A.aperta) sorveglia(A.aperta); const box = $("#studio-box"); if (box && document.body.dataset.tab === "studio") { const giu = inFondo(); ridisegnaTenendo(box, render()); lettoreInAlto(); if (giu) A.seguo = true; setTimeout(() => segna(false), 0); const c = box.querySelector(".ass-chat"); if (c && A.scorri) { A.scorri = false; const u = c.lastElementChild; if (u && !lettoreAttivo() && A.seguo) u.scrollIntoView({ block: "start" }); } } }
  // v206: ridisegna lo Studio ma lascia AL SUO POSTO il campo in cui stai scrivendo (testo, cursore e tastiera restano)
  function ridisegnaTenendo(box, html) {
    const a = document.activeElement;
    if (!a || !a.id || !box.contains(a) || !/^(TEXTAREA|INPUT)$/.test(a.tagName)) { box.innerHTML = html; return; }
    const tmp = document.createElement("div"); tmp.innerHTML = html;
    const nu = tmp.querySelector("#" + CSS.escape(a.id)); if (!nu || nu.tagName !== a.tagName) { box.innerHTML = html; return; }
    const vec = [], nuo = []; for (let x = a; x !== box; x = x.parentNode) vec.unshift(x); for (let x = nu; x !== tmp; x = x.parentNode) nuo.unshift(x);
    if (vec.length !== nuo.length || vec.some((x, k) => x.tagName !== nuo[k].tagName)) { box.innerHTML = html; return; }
    const attr = (o, n) => { [...o.attributes].forEach((x) => { if (!n.hasAttribute(x.name) && x.name !== "style") o.removeAttribute(x.name); }); [...n.attributes].forEach((x) => { if (x.name !== "style" && o.getAttribute(x.name) !== x.value) o.setAttribute(x.name, x.value); }); };
    let op = box, np = tmp;
    for (let d = 0; d < vec.length; d++) {
      const tieni = vec[d], nk = nuo[d], figli = [...np.childNodes], k = figli.indexOf(nk);
      [...op.childNodes].forEach((x) => { if (x !== tieni) x.remove(); });
      figli.slice(0, k).forEach((x) => op.insertBefore(x, tieni)); figli.slice(k + 1).forEach((x) => op.appendChild(x));
      attr(tieni, nk); op = tieni; np = nk;
    }
  }
  // v206 REGOLA 4: la chat scende da sola solo se eri già in fondo; altrimenti compare «↓ nuovi»
  const inFondo = () => { const se = document.scrollingElement || document.documentElement; return se.scrollTop + window.innerHeight >= se.scrollHeight - 260; };
  window.addEventListener("scroll", () => { if (document.body.dataset.tab !== "studio" || !A.aperta) return; const f = inFondo(); if (f !== A.seguo) { A.seguo = f; if (f && A.nuovi) { A.nuovi = 0; pillNuovi(); } } }, { passive: true });
  function pillNuovi() {
    let b = document.getElementById("ass-nuovi"); const n = A.nuovi || 0;
    if (!n || !A.aperta || document.body.dataset.tab !== "studio") { if (b) b.remove(); return; }
    if (!b) { b = document.createElement("button"); b.id = "ass-nuovi"; b.className = "ass-nuovi"; b.onclick = () => { A.nuovi = 0; A.seguo = true; pillNuovi(); const L2 = document.querySelectorAll("#studio-box .ass-a, #studio-box .ass-u, #studio-box .ass-scrive"), x = L2[L2.length - 1]; if (x) x.scrollIntoView({ block: "end", behavior: "smooth" }); }; document.body.appendChild(b); }
    b.textContent = `↓ ${n === 1 ? "1 nuovo" : n + " nuovi"}`;
  }
  // strumenti che rispondono a voce in chat (non sono documenti da mettere nel Faldone)
  const NON_DOC = ["checklist", "controlla", "decidi", "insegna", "piano", "diagnosi", "lezioni", "decisioni", "quale"];
  function promptQuale(p) {
    const sq = squadra(p), mods = Object.entries(MOD()).filter(([k, m]) => m.sez && (m.per || []).some((x) => sq.includes(x))).map(([k, m]) => `${k} = ${m.nome}`);
    const calc = ((window.CALCOLI || {}).CALC || []).filter((c) => (c.per || []).some((x) => sq.includes(x))).map((c) => `${c.id} = ${c.nome}`);
    const str = Object.entries(AZIONI).filter(([k]) => k !== "quale").map(([k, v]) => `${k} = ${v[0].replace(/^\S+\s/, "")}`);
    return `L'utente descrive cosa gli serve: indica gli STRUMENTI DELL'APP più adatti, da 1 a 3, in ordine di utilità. Prima una frase breve, poi una riga per ognuno nel formato esatto «APRI: <modello|calcolo|strumento> | <id> | <perché, massimo 15 parole>». Usa SOLO gli id di questi elenchi; se nessuno va bene dillo e spiega cosa fare.
MODELLI (documenti guidati): ${mods.join("; ")}.
CALCOLATORI: ${calc.join("; ")}.
STRUMENTI: ${str.join("; ")}.`;
  }

  // ---------- 📁 FALDONE della pratica: caricati da te, preparati dallo Studio, da software, cosa manca ----------
  const CAT_DOC = ["Identità e deleghe", "Catasto", "Titoli edilizi e urbanistica", "Contratti e atti", "Progetto, disegni e calcoli", "Foto e sopralluogo", "Certificazioni e impianti", "Corrispondenza ed enti", "Da software", "Altro"];
  const STATI_DOC = { bozza: "✏️ In preparazione", rivedere: "🔁 Da rivedere: manca qualcosa", inviato: "📤 Inviato", firmato: "✍️ Firmato" };
  function catDa(d) {
    if (d.cat) return d.cat; const n = normQ(d.nome || "");
    if (d.sw || (!/pdf|image\/|word/.test(d.mime || "") && !/\.(pdf|jpe?g|png|docx?)$/.test(n))) return "Da software";
    if (/identit|carta d|patente|passaporto|delega|procura|codice fiscale|tessera/.test(n)) return "Identità e deleghe";
    if (/visura|planimetri|catast|docfa|pregeo|estratto di mappa|mappa/.test(n)) return "Catasto";
    if (/cila|scia|permesso|condono|sanatoria|concessione|licenza|agibilit|prg|puc|urbanistic|cdu/.test(n)) return "Titoli edilizi e urbanistica";
    if (/contratt|rogito|atto|compravendit|preliminare|successione|comodato|locazion/.test(n)) return "Contratti e atti";
    if (/progett|tavol|pianta|prospett|sezion|computo|relazion|calcol|dwg|dxf/.test(n)) return "Progetto, disegni e calcoli";
    if (/ape|conformit|certific|collaudo|dichiarazion|impiant|cpi/.test(n)) return "Certificazioni e impianti";
    if (/pec|lettera|comunicazion|richiesta|diffida|verbale|protocoll/.test(n)) return "Corrispondenza ed enti";
    if (/^image\//.test(d.mime || "") || /foto|img|sopralluog/.test(n)) return "Foto e sopralluogo";
    return "Altro";
  }
  const softwareTeam = (p) => { const L = [], v = new Set(); squadra(p).forEach((id) => (SOFTWARE[id] || []).forEach((sw) => { if (!v.has(sw)) { v.add(sw); L.push({ sw, fig: id }); } })); return L; };
  const titoloDoc = (m) => m.sw ? "🧰 " + m.sw + (m.swc ? " – " + m.swc : "") : m.mid ? ((MOD()[m.mid] || {}).ic || "📄") + " " + (MOD()[m.mid] || {}).nome : m.az && AZIONI[m.az] ? AZIONI[m.az][0] : "📄 " + String(m.t || "").split("\n").find((x) => x.trim()).replace(/[#*]/g, "").trim().slice(0, 70);
  function prodotti(pid) { const M = msgsDi(pid); return M.map((m, i) => ({ m, i, d: m.d || (M[i - 1] || {}).d || 0 })).filter((x) => eDoc(x.m)); }
  const GENERICHE = new Set(["eventuale", "eventuali", "comune", "copia", "rilasciata", "aggiornata", "aggiornate", "aggiornati", "necessari", "presenti", "documenti", "proprietario", "cliente", "committente", "richiesta", "tecnico", "dichiarazione"]);
  const chiaveDoc = (t) => normQ(t).replace(/[^a-z0-9]+/g, " ").trim().slice(0, 80);
  function checklistDoc(p) {
    const G = window.GUIDE || {}, dalTitolo = Object.keys(G).filter((k) => k.length >= 3 && new RegExp("\\b" + k + "\\b", "i").test(p.titolo || "")).concat(/sanatori|salva ?casa|36.?bis/i.test(p.titolo || "") && G.salvacasa ? ["salvacasa"] : []);
    const M = msgsDi(p.id), mids = [...new Set([...M.filter((m) => m.mid).map((m) => m.mid), ...docInCorso(p).map((d) => d.mid), ...(p.proposti || []), ...dalTitolo])].filter((mid) => G[mid]);
    const SIN = { "Foto e sopralluogo": "fotografica fotografie", "Catasto": "catastale planimetria visura", "Identità e deleghe": "documento identita delega" };
    const D = (A.docs[p.id] || []).map((d) => normQ(d.nome + " " + catDa(d) + " " + (SIN[catDa(d)] || "") + " " + (d.sw || "") + " " + String(d.testo || "").slice(0, 3000))).join(" | "), out = [], visti = new Set();
    mids.forEach((mid) => (window.GUIDE[mid].doc || []).forEach((t) => { const k = chiaveDoc(t); if (visti.has(k)) return; visti.add(k);
      const man = (p.chk || {})[k], parole = (normQ(t).match(/[a-z]{6,}/g) || []).filter((w) => !GENERICHE.has(w)).map((w) => w.slice(0, -2));
      const auto = parole.some((w) => new RegExp("(^|[^a-z])" + w).test(D)) ? "ok" : "manca";
      out.push({ k, t, mid, st: man || auto, man: !!man }); }));
    return out;
  }
  function contaFaldone(p) { const D = A.docs[p.id] || [], C = checklistDoc(p); return { car: D.length, prep: prodotti(p.id).length, manca: C.filter((c) => c.st === "manca").length, C }; }
  function istrFaldone(p) {
    const D = A.docs[p.id] || [], P = prodotti(p.id), C = checklistDoc(p); if (!D.length && !P.length && !C.length) return "";
    return maschera(`\n\n=== FALDONE DELLA PRATICA ===
Caricati dall'utente: ${D.length ? D.map((d) => `${d.nome} [${catDa(d)}${d.sw ? ", " + d.sw : ""}]`).join("; ") : "nessuno"}.
Preparati dallo studio: ${P.length ? P.map((x) => `${titoloDoc(x.m)} (${STATI_DOC[x.m.st || "bozza"]})`).join("; ") : "nessuno"}.
${C.length ? `Documenti che servono: ${C.map((c) => `${c.t} = ${c.st === "ok" ? "c'è" : c.st === "studio" ? "lo prepara lo studio" : "MANCA"}`).join("; ")}.
Se per rispondere o per preparare un documento serve qualcosa che MANCA, dillo chiaramente e indica a chi chiederlo.` : ""}`, p.id);
  }
  const swPrompt = (sw, cosa) => `Prepara l'ELABORATO che lo studio produce con il software «${sw}» per questa pratica${cosa ? ": " + cosa : ""}. Riproduci struttura, sezioni, tabelle, codici e campi tipici di quello che esce da quel software (intestazioni, voci, riepiloghi, quadri), con contenuti completi e specifici per questa pratica. Se il software lavora con dati in tabella (voci di computo, elenchi, quantità, parametri), aggiungi una TABELLA in formato | colonna | colonna | pronta da copiare in Excel e importare nel software. Dove mancano dati usa segnaposto tra parentesi quadre. In fondo scrivi «Da completare in ${sw}:» con i passaggi pratici (cosa inserire, controllare, stampare, firmare, trasmettere): l'elaborato ufficiale va generato, firmato e trasmesso con il software o il portale originale. Non dire di aver usato davvero il software.`;
  function htmlWord(testo, titolo) {
    const corpo = md(String(testo).replace(/\s?\[[NAB]\d+\]/g, ""), { news: [], atti: [], bandi: [] });
    return `\ufeff<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>${esc(titolo || "documento")}</title><style>body{font-family:Calibri,Arial,sans-serif;font-size:12pt;line-height:1.4}h4{font-size:13pt;margin:14pt 0 4pt}</style></head><body>${corpo}</body></html>`;
  }
  const nomeFile = (t) => String(t || "documento").replace(/[\\/:*?"<>|#{}]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 70) || "documento";
  async function zipFaldone(pid) {
    const p = pratica(pid); if (!p) return; await caricaDocs(pid);
    const enc = new TextEncoder(), files = [], idx = [`FALDONE: ${p.titolo}`, `Creato il ${new Date().toLocaleString("it-IT")}`, ""];
    const D = A.docs[pid] || [];
    idx.push("01 CARICATI DA TE"); for (const d of D) { const cat = catDa(d); try { files.push({ nome: `01 Caricati da te/${cat}/${nomeFile(d.nome)}`, dati: new Uint8Array(await d.blob.arrayBuffer()) }); idx.push(`- [${cat}] ${d.nome}${d.sw ? " (" + d.sw + ")" : ""}`); } catch (e) {} }
    idx.push("", "02 PREPARATI DALLO STUDIO");
    let k = 0; for (const x of prodotti(pid)) { const t = titoloDoc(x.m).replace(/^\S+\s/, ""), dir = x.m.sw ? "03 Elaborati come da software" : "02 Preparati dallo Studio";
      files.push({ nome: `${dir}/${String(++k).padStart(2, "0")} ${nomeFile(t)}.docx`, dati: new Uint8Array(await (await docxDa(compila(x.m.t, pid, x.m.mid))).arrayBuffer()) });
      idx.push(`- ${t} · ${nomeFig(x.m.fig)} · ${x.d ? dataB(x.d) : ""} · ${STATI_DOC[x.m.st || "bozza"]}${superato(p, x.m) ? " · ⚠️ da aggiornare" : ""}`); }
    const C = checklistDoc(p); if (C.length) { idx.push("", "COSA SERVE"); C.forEach((c) => idx.push(`${c.st === "ok" ? "[x]" : c.st === "studio" ? "[S]" : "[ ]"} ${c.t}`)); }
    files.unshift({ nome: "00 Indice del faldone.txt", dati: enc.encode(idx.join("\r\n")) });
    const blob = zipStore(files, "application/zip"), a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = `Faldone - ${nomeFile(p.titolo)} - ${new Date().toISOString().slice(0, 10)}.zip`; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    window.__ultimoZip = { n: files.length, nomi: files.map((f) => f.nome), indice: idx.join("\n") };
  }
  function cardDoc(m, i, p, fm) {
    return `<div class="ass-a ass-doccard" data-mi="${i}"><div class="ass-chi">${fm.ic} ${esc(fm.nome)}</div><p>📄 Ho preparato <b>${esc(titoloDoc(m).replace(/^\S+\s/, ""))}</b>. È nel 📁 Faldone: lì lo leggi, lo modifichi, lo scarichi o lo elimini.</p>${m.nota ? `<div class="ass-docnota">📝 ${md(m.nota, { news: [], atti: [], bandi: [] })}</div>` : ""}${(m.calc || []).map((k) => `<div class="ass-calcres"><div class="ass-calcres-t">${k.ic || "🧮"} ${esc(k.nome)} <small>calcolato dal telefono</small></div>${k.html}</div>`).join("")}
      ${superato(p, m) ? `<div class="ass-drift">⚠️ <b>I dati della pratica sono cambiati dopo questo documento.</b>${m.mid || m.az || m.sw ? ` <button class="mini ass-si" data-ass-rigen="${i}">🔄 Rigenera</button>` : ""}</div>` : ""}
      <div class="ass-piede"><small>${STATI_DOC[m.st || "bozza"]}</small><span><button class="mini ass-si" data-ass-apridoc="${i}">📁 Apri l'elaborato</button> <button class="mini" data-ass-word="${i}">⬇️ Word</button> <button class="mini" data-ass-pesce="${i}" title="Revisione a mente fresca">🐟</button></span></div></div>`;
  }
  // confronto tra due versioni, frase per frase
  function confronta(a, b) {
    const sp = (t) => String(t || "").split(/(?<=[.!?;:])\s+|\n+/).map((x) => x.trim()).filter(Boolean).slice(0, 400);
    const X = sp(a), Y = sp(b), n = X.length, m = Y.length, L = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = X[i] === Y[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    const out = []; let i = 0, j = 0;
    while (i < n && j < m) { if (X[i] === Y[j]) { out.push(["=", X[i]]); i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) out.push(["-", X[i++]]); else out.push(["+", Y[j++]]); }
    while (i < n) out.push(["-", X[i++]]); while (j < m) out.push(["+", Y[j++]]);
    return out;
  }
  function vistaVersioni(p, i, m) {
    const V = m.ver || []; if (!V.length) return "";
    if (A.cmpVer != null && V[A.cmpVer]) { const D = confronta(compila(V[A.cmpVer].t, p.id, m.mid), compila(m.t, p.id, m.mid)), ag = D.filter((x) => x[0] === "+").length, tl = D.filter((x) => x[0] === "-").length;
      return `<div class="ass-vers"><b>🕘 Cosa è cambiato rispetto alla versione del ${dataB(V[A.cmpVer].d)}</b><small>${ag} parti aggiunte · ${tl} tolte</small><div class="ass-diff">${D.map(([k, t]) => k === "=" ? `<span>${esc(t)} </span>` : k === "+" ? `<ins>${esc(t)} </ins>` : `<del>${esc(t)} </del>`).join("")}</div><div class="ass-vbtn"><button class="mini" data-ass-vripr="${A.cmpVer}">↩️ Torna a questa versione</button><button class="mini" data-ass-vchiudi>Chiudi il confronto</button></div></div>`; }
    return A.verAperte ? `<div class="ass-vers"><b>🕘 Versioni precedenti</b>${V.map((v, j) => `<div class="ass-doc"><span>${dataB(v.d)} <small>${esc(v.perche || "")}</small></span><span class="ass-fbtn"><button class="mini" data-ass-vcmp="${j}">🔍 Confronta</button><button class="mini" data-ass-vripr="${j}">↩️ Ripristina</button></span></div>`).reverse().join("")}</div>` : "";
  }
  function pannelloOcchi(p, i) {
    const m = msgsDi(p.id)[i], sel = A.occhi || [m.fig];
    return `<div class="ass-vers"><b>🐟🐟 Revisione a più occhi</b><small class="ass-nota">Ogni revisore legge il documento a mente fresca dal punto di vista della sua professione. Ognuno usa 1 richiesta.</small><div class="ass-check ass-check2">${squadraPiu(p, m).map((id) => { const x = FIGURE.find((y) => y.id === id); return `<label><input type="checkbox" data-occhio="${id}"${sel.includes(id) ? " checked" : ""}> ${x.ic} ${esc(x.nome)}</label>`; }).join("")}</div><div class="ass-vbtn"><button class="pop-btn" data-ass-occhivai="${i}">🐟 Avvia le revisioni</button><button class="mini" data-ass-occhino>Annulla</button></div></div>`;
  }
  const squadraPiu = (p, m) => [...new Set([m.fig, ...squadra(p), "avvocato", "ingegnere", "geometra", "commercialista", "sicurezza", "architetto"])].filter((id) => FIGURE.some((x) => x.id === id)).slice(0, 10);
  function vistaDoc(p, i) {
    const M = msgsDi(p.id), m = M[i]; if (!eDoc(m)) { A.vediDoc = null; return ""; }
    const fm = FIGURE.find((y) => y.id === m.fig) || {}, d = m.d || (M[i - 1] || {}).d;
    return `<div class="ass-docs ass-fald ass-viewer"><div class="ass-fald-top"><button class="mini" data-ass-chiudidoc>← Faldone</button><b>${esc(titoloDoc(m))}</b></div>
      <small class="ass-vmeta">${fm.ic || ""} ${esc(fm.nome || "")}${d ? " · " + dataB(d) : ""}${m.ed ? " · modificato il " + dataB(m.ed) : ""}</small>
      <select class="ass-fsel" data-docst="${i}" aria-label="Stato">${Object.entries(STATI_DOC).map(([k, v]) => `<option value="${k}"${(m.st || "bozza") === k ? " selected" : ""}>${v}</option>`).join("")}</select>
      ${superato(p, m) ? `<div class="ass-drift">⚠️ <b>I dati della pratica sono cambiati dopo questo documento.</b> Rigeneralo prima di inviarlo.</div>` : ""}
      <div class="ass-vbtn">${A.modDoc ? `<button class="mini ass-si" data-ass-salvadoc="${i}">💾 Salva</button><button class="mini" data-ass-annmod>Annulla</button>` : `<button class="mini" data-ass-word="${i}">⬇️ Word</button><button class="mini" data-ass-moddoc="${i}">✏️ Modifica</button><button class="mini" data-ass-pesce="${i}">🐟 Revisione</button><button class="mini" data-ass-occhi="${i}">🐟🐟 Più occhi</button>${(m.ver || []).length ? `<button class="mini" data-ass-vers>🕘 Versioni (${m.ver.length})</button>` : ""}${m.mid || m.az || m.sw ? `<button class="mini" data-ass-rigen="${i}">🔄 Rigenera</button>` : ""}<button class="mini" data-ass-copia="${i}">Copia</button><button class="mini" data-ass-deldoc="${i}">🗑 Elimina</button>`}</div>
      ${A.occhiDoc === i ? pannelloOcchi(p, i) : ""}${vistaVersioni(p, i, m)}
      ${A.modDoc ? `<textarea id="ass-doctxt" class="ass-doctxt" rows="18">${esc(m.t)}</textarea><small class="ass-nota">I dati tra {{ }} li inserisce l'app (cliente, immobile, tecnico): lasciali così.</small>` : `<div class="ass-docbody">${md(compila(m.t, p.id, m.mid), { news: [], atti: [], bandi: [] })}</div>`}
      ${m.nota && !A.modDoc ? `<div class="ass-docnota">📝 <b>Da completare</b>${md(m.nota, { news: [], atti: [], bandi: [] })}</div>` : ""}</div>`;
  }
  // ---------- 🎨 carta intestata dello Studio ----------
  const CAMPI_STILE = [["nome", "Nome dello Studio", "es. Studio Tecnico Associato Caruso"], ["sotto", "Sottotitolo", "es. Ingegneria · Architettura · Geometri · Consulenza"], ["indirizzo", "Indirizzo", "via, numero, CAP, città"], ["tel", "Telefono", ""], ["email", "Email", ""], ["pec", "PEC", ""], ["piva", "Partita IVA", ""], ["piede", "Piè di pagina", "es. Documento riservato al committente"], ["firmatario", "Chi firma", "es. Geom. Mario Rossi"], ["titoloFirma", "Titolo e iscrizione", "es. Collegio dei Geometri di Caserta n. 1234"]];
  function anteprimaStile(st) {
    const col = st.colore || "#1e40af", info = [st.indirizzo, st.tel, st.email, st.pec && "PEC " + st.pec, st.piva && "P.IVA " + st.piva].filter(Boolean).join(" · ");
    return `<div class="st-foglio"><div class="st-testa" style="border-color:${esc(col)}">${st.logo ? `<img src="${st.logo}" alt="Logo">` : ""}<b style="color:${esc(col)}">${esc(st.nome || "Nome dello Studio")}</b>${st.sotto ? `<small>${esc(st.sotto)}</small>` : ""}${info ? `<small>${esc(info)}</small>` : ""}</div>
      <div class="st-corpo"><b>RELAZIONE TECNICA</b><span></span><span></span><span class="c"></span>${st.firmaAuto && (st.firmatario || st.titoloFirma) ? `<div class="st-firma">Il tecnico<br><b>${esc(st.firmatario || "")}</b><br><small>${esc(st.titoloFirma || "")}</small></div>` : ""}</div>
      <div class="st-piede" style="border-color:${esc(col)}"><small>${esc(st.piede || st.nome || "")}</small><small>Pag. 1 di 3</small></div></div>`;
  }
  function editorStile() {
    const t = tecnico(), st = A.stileTmp || (A.stileTmp = Object.assign({ firmatario: [t.titolo, t.nome].filter(Boolean).join(" "), titoloFirma: t.albo || "", indirizzo: t.studio || "", email: t.email || "", pec: t.pec || "", tel: t.tel || "", piva: t.piva || "", firmaAuto: true }, get("ass_stile", {}) || {}));
    return `<div class="ass-docs ass-fald ass-stile"><div class="ass-fald-top"><button class="mini" data-ass-stchiudi>← Faldone</button><b>🎨 Carta intestata dello Studio</b></div>
      <small class="ass-nota">Vale per tutti i documenti Word: elaborati, ZIP del faldone, verbali. Si imposta una volta.</small>
      <div id="ass-stprev">${anteprimaStile(st)}</div>
      <label class="mini ass-imp">🖼️ ${st.logo ? "Cambia logo" : "Carica il logo"}<input type="file" accept="image/*" id="ass-stlogo" hidden></label>${st.logo ? `<button class="mini" data-ass-stnologo>Togli logo</button>` : ""}
      <label class="ass-campo"><small>Colore</small><input type="color" data-st="colore" value="${esc(st.colore || "#1e40af")}"></label>
      ${CAMPI_STILE.map(([k, l, ph]) => `<label class="ass-campo"><small>${l}</small><input type="text" data-st="${k}" value="${esc(st[k] || "")}" placeholder="${esc(ph)}" autocomplete="off"></label>`).join("")}
      <label class="ass-check"><input type="checkbox" data-st="firmaAuto"${st.firmaAuto ? " checked" : ""}> Aggiungi in fondo luogo, data e firma</label>
      <div class="ass-vbtn"><button class="pop-btn" data-ass-stsalva>💾 Salva la carta intestata</button>${get("ass_stile", null) ? `<button class="mini" data-ass-stvia>Usa fogli senza intestazione</button>` : ""}</div></div>`;
  }
  function pannelloGate(p) {
    const g = A.gate; if (!g) return ""; const m = msgsDi(p.id)[g.i]; if (!eDoc(m)) { A.gate = null; return ""; }
    return `<div class="ass-gate"><b>🚦 Prima di segnarlo come inviato</b><small>${esc(titoloDoc(m))}</small><ul>${g.pr.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>${pannelloNorme(p, g.i)}
      <div class="ass-vbtn"><button class="mini" data-ass-pesce="${g.i}">🐟 Revisione</button>${superato(p, m) && (m.mid || m.az || m.sw) ? `<button class="mini" data-ass-rigen="${g.i}">🔄 Rigenera</button>` : ""}<button class="mini" data-ass-apridoc="${g.i}" data-gate-mod="1">✏️ Correggi</button><button class="mini ass-si" data-ass-gateok="${g.i}">📤 Invia lo stesso</button><button class="mini" data-ass-gateno>Annulla</button></div></div>`;
  }
  // ---------- 📎 PDF per i portali: unisce, alleggerisce le foto, numera i file (pdf-lib, sul telefono) ----------
  // ---------- 📝 MODULI UFFICIALI COMPILATI DA SOLI (v200, idea da pdfme, MIT) ----------
  // Carichi nel Faldone il modulo PDF del Comune o della Regione (CILA, SCIA, agibilità, VVF…) nella versione «compilabile».
  // L'IA guarda le caselle e decide cosa ci va; i dati personali NON escono dal telefono: l'IA risponde con i segnaposto
  // ({{CLIENTE.NOME}}…) e l'app li riempie. Il PDF compilato torna nel Faldone accanto all'originale.
  async function compilaModulo(pid, id) {
    const p = pratica(pid), d = (A.docs[pid] || []).find((x) => x.id === id); if (!p || !d) return;
    const st = (t) => { A.modStato = { id, t }; aggiorna(); };
    st("⏳ Leggo le caselle del modulo…");
    try {
      const L = await caricaPdfLib(), pdf = await L.PDFDocument.load(await d.blob.arrayBuffer(), { ignoreEncryption: true }), form = pdf.getForm();
      const tipo = (f) => f instanceof L.PDFCheckBox ? "spunta" : f instanceof L.PDFRadioGroup ? "scelta" : f instanceof L.PDFDropdown || f instanceof L.PDFOptionList ? "menu" : f instanceof L.PDFTextField ? "testo" : "";
      const campi = form.getFields().map((f) => ({ f, n: f.getName(), t: tipo(f) })).filter((x) => x.t && !(x.f.isReadOnly && x.f.isReadOnly()));
      if (!campi.length) { st("❌ Questo PDF non ha caselle da riempire (è un modulo da stampare). Sul sito del Comune o della Regione cerca la versione «compilabile» o «editabile» del modulo e caricala qui: la riempio io."); return; }
      const S = segnaposto(pid), im = p.imm || {};
      const elenco = campi.slice(0, 400).map((x) => `${x.n} | ${x.t}${x.t === "scelta" || x.t === "menu" ? " | opzioni: " + (x.f.getOptions() || []).slice(0, 12).join(" / ") : ""}`).join("\n");
      const dati = Object.entries(S).map(([k, v]) => `{{${k}}} = ${v[1]}${v[0] ? "" : " (VUOTO)"}`).join("\n");
      const caso = maschera([`Pratica: ${p.titolo}`, im.comune ? `Comune: ${im.comune}` : "", im.categoria ? `Categoria catastale: ${im.categoria}` : "", (p.fatti || []).length ? "Fatti: " + p.fatti.slice(-15).map((x) => x.t).join("; ") : "", p.note ? "Note: " + p.note.slice(0, 1500) : "", (p.decisioni || []).length ? "Decisioni: " + p.decisioni.slice(-6).map((x) => x.t).join("; ") : ""].filter(Boolean).join("\n"), pid);
      st(`⏳ Il tecnico sta compilando ${campi.length} caselle…`);
      const r = await rispondi(`MODULO: ${d.nome}\n\nCASELLE DEL PDF (nome | tipo | opzioni):\n${elenco}\n\nDATI DISPONIBILI (segnaposto):\n${dati}\n\nLA PRATICA:\n${caso}`, { leggero: false, senzaStoria: true, lungo: true, sistema: `Sei il tecnico di uno studio in provincia di Caserta e compili un modulo ufficiale (edilizia, catasto, antincendio, fisco) con i dati della pratica. Per ogni casella che sai riempire con certezza scegli: per le caselle di TESTO il segnaposto giusto tra quelli disponibili (es. {{CLIENTE.NOME}}, {{IMMOBILE.INDIRIZZO}}, {{TECNICO.ALBO}}) oppure un testo breve tratto dalla pratica (descrizione dell'intervento, riferimenti normativi, date note); per le SPUNTE true solo se dalla pratica risulta vero (es. il tipo di intervento, il titolo del dichiarante, il tecnico incaricato); per SCELTA e MENU una delle opzioni scritta identica. Non scrivere mai nomi, codici fiscali o indirizzi veri: usa solo i segnaposto. Lascia fuori le caselle che non sai o che deve decidere il tecnico (asseverazioni, firme, importi non noti). Rispondi SOLO con JSON valido: {"campi":{"nome casella":"valore" | true},"da_fare":["max 6 cose da completare o verificare a mano, in italiano semplice"]}` });
      const j = jsonOk(r.testo), V = j.campi || {}; let n = 0;
      const lat = (t) => String(t).normalize("NFC").replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, "-").replace(/[^\x20-\x7e\xa0-\xff\n]/g, "");
      for (const x of campi) {
        if (!(x.n in V)) continue; const v = V[x.n];
        try {
          if (x.t === "spunta") { if (v === true || /^(true|s[iì]|x)$/i.test(String(v))) { x.f.check(); n++; } }
          else if (x.t === "scelta" || x.t === "menu") { const o = (x.f.getOptions() || []).find((y) => y.toLowerCase() === String(v).toLowerCase()); if (o) { x.f.select(o); n++; } }
          else { const t = compila(String(v), pid); if (t && !/\[[^\]]{3,}\]/.test(t)) { const ml = x.f.getMaxLength && x.f.getMaxLength(); x.f.setText(lat(ml ? t.slice(0, ml) : t)); n++; } }
        } catch (e) {}
      }
      try { form.updateFieldAppearances(await pdf.embedFont(L.StandardFonts.Helvetica)); } catch (e) {}
      const blob = new Blob([await pdf.save()], { type: "application/pdf" }), nome = d.nome.replace(/\.pdf$/i, "") + " - compilato.pdf";
      await addDoc({ id: nuovoId(), pid, nome, mime: "application/pdf", size: blob.size, blob, creato: Date.now(), escluso: true, cat: d.cat || "Corrispondenza ed enti", compilato: { da: d.id, n, tot: campi.length, mod: r.modello } });
      await caricaDocs(pid);
      st(`✅ Compilate ${n} caselle su ${campi.length}: trovi «${nome}» qui nel Faldone. ${(j.da_fare || []).length ? "Da completare a mano: " + j.da_fare.slice(0, 6).join("; ") + "." : ""} Controllalo sempre prima di firmarlo.`);
    } catch (e) { st("❌ Non sono riuscito a compilarlo: " + (/JSON/.test(e.message) ? "l'IA ha risposto in modo confuso, riprova" : e.message === "ANNULLATO" ? "annullato" : e.message)); }
  }
  function caricaPdfLib() { return window.PDFLib ? Promise.resolve(window.PDFLib) : new Promise((ok, ko) => { const sc = document.createElement("script"); sc.src = "vendor/pdflib/pdf-lib.min.js"; sc.onload = () => ok(window.PDFLib); sc.onerror = () => ko(new Error("pdf-lib")); document.head.appendChild(sc); }); }
  const WINANSI = new Set([0x20ac, 0x201a, 0x192, 0x201e, 0x2026, 0x2020, 0x2021, 0x2c6, 0x2030, 0x160, 0x2039, 0x152, 0x17d, 0x2018, 0x2019, 0x201c, 0x201d, 0x2022, 0x2013, 0x2014, 0x2dc, 0x2122, 0x161, 0x203a, 0x153, 0x17e, 0x178]);
  const pulisciWA = (t) => [...String(t || "")].map((ch) => { const c = ch.codePointAt(0); return c === 9 ? " " : (c >= 32 && c < 127) || (c >= 160 && c <= 255) || WINANSI.has(c) ? ch : c === 0x2192 ? "->" : ""; }).join("");
  async function fotoLeggera(blob, max, q) { const u = URL.createObjectURL(blob), im = new Image(); im.src = u; await im.decode(); const k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement("canvas"); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); return { bytes: new Uint8Array(await (await new Promise((ok) => c.toBlob(ok, "image/jpeg", q))).arrayBuffer()), w: c.width, h: c.height }; }
  async function testoInPdf(L, doc, testo, titolo) {
    const { StandardFonts, rgb } = L, fN = await doc.embedFont(StandardFonts.Helvetica), fB = await doc.embedFont(StandardFonts.HelveticaBold), st = get("ass_stile", null) || {};
    const W = 595.28, H = 841.89, M = 56; let pg, y;
    const nuova = () => { pg = doc.addPage([W, H]); y = H - M; if (st.nome) { pg.drawText(pulisciWA(st.nome), { x: M, y: H - 34, size: 9, font: fB, color: rgb(0.12, 0.25, 0.69) }); pg.drawLine({ start: { x: M, y: H - 40 }, end: { x: W - M, y: H - 40 }, thickness: 0.6, color: rgb(0.12, 0.25, 0.69) }); } };
    const riga = (t, f, sz, rientro = 0) => { const parole = pulisciWA(t).split(/\s+/); let cur = ""; const out = []; parole.forEach((w) => { const prova = cur ? cur + " " + w : w; if (f.widthOfTextAtSize(prova, sz) > W - 2 * M - rientro && cur) { out.push(cur); cur = w; } else cur = prova; }); if (cur) out.push(cur); out.forEach((r) => { if (y < M + sz) nuova(); pg.drawText(r, { x: M + rientro, y, size: sz, font: f }); y -= sz * 1.35; }); };
    nuova();
    mdBlocchi(testo).forEach((b) => { if (b.titolo) { riga(b.titolo, fB, 14); y -= 6; } else if (b.h) { y -= 4; riga(b.h, fB, 12); } else if (b.tab) { b.tab.forEach((r, k) => riga(r.join("  |  "), k ? fN : fB, 9.5)); y -= 4; } else if (b.p != null) { const t = String(b.p).replace(/\*\*/g, ""), el = /^[-•*]\s+/.test(t); riga(el ? "• " + t.replace(/^[-•*]\s+/, "") : t, fN, 10.5, el ? 10 : 0); y -= 2; } });
    if (titolo) doc.setTitle(pulisciWA(titolo));
  }
  async function pdfDi(L, voce, forza) {
    const doc = await L.PDFDocument.create();
    if (voce.tipo === "m") await testoInPdf(L, doc, compila(voce.m.t, A.aperta, voce.m.mid), voce.nome);
    else if (/pdf/.test(voce.d.mime)) { const src = await L.PDFDocument.load(new Uint8Array(await voce.d.blob.arrayBuffer()), { ignoreEncryption: true }); (await doc.copyPages(src, src.getPageIndices())).forEach((pp) => doc.addPage(pp)); }
    else { const f = await fotoLeggera(voce.d.blob, forza ? 1200 : 1600, forza ? 0.55 : 0.75), im = await doc.embedJpg(f.bytes), W = 595.28, H = 841.89, k = Math.min((W - 60) / f.w, (H - 80) / f.h), pg = doc.addPage([W, H]); pg.drawImage(im, { x: (W - f.w * k) / 2, y: (H - f.h * k) / 2, width: f.w * k, height: f.h * k }); }
    return doc;
  }
  function vociPortale(p) { const P = prodotti(p.id).map((x) => ({ k: "m:" + x.i, tipo: "m", m: x.m, nome: titoloDoc(x.m).replace(/^\S+\s/, "") })), D = (A.docs[p.id] || []).filter((d) => /pdf|^image\//.test(d.mime)).map((d) => ({ k: "d:" + d.id, tipo: "d", d, nome: d.nome.replace(/\.[a-z0-9]+$/i, "") })); return [...P, ...D]; }
  async function creaPdfPortale() {
    const p = pratica(A.aperta); if (!p) return; const tutte = vociPortale(p), sel = (A.pdfSel || []).map((k) => tutte.find((v) => v.k === k)).filter(Boolean);
    if (!sel.length) { A.errore = "Scegli almeno un documento."; aggiorna(); return; }
    const lim = (+A.pdfLim || 0) * 1048576, unico = A.pdfModo !== "separati"; A.pdfStato = "Preparo i PDF…"; A.errore = ""; aggiorna();
    try {
      const L = await caricaPdfLib(), oggi = new Date().toISOString().slice(0, 10), nf = (k, v) => `${String(k + 1).padStart(2, "0")}_${nomeFile(v.nome).replace(/\s+/g, "_")}.pdf`;
      const costruisci = async (forza) => { if (unico) { const tot = await L.PDFDocument.create(); for (const v of sel) { A.pdfStato = `Aggiungo: ${v.nome}…`; aggiorna(); const d = await pdfDi(L, v, forza); (await tot.copyPages(d, d.getPageIndices())).forEach((pp) => tot.addPage(pp)); } tot.setTitle(pulisciWA(p.titolo)); return [{ nome: `Per il portale - ${nomeFile(p.titolo)} - ${oggi}.pdf`, dati: await tot.save() }]; }
        const out = []; for (let k = 0; k < sel.length; k++) { A.pdfStato = `Preparo: ${sel[k].nome}…`; aggiorna(); out.push({ nome: nf(k, sel[k]), dati: await (await pdfDi(L, sel[k], forza)).save() }); } return out; };
      let F = await costruisci(false), peso = F.reduce((s2, f) => s2 + f.dati.length, 0), alleggerito = false;
      if (lim && (unico ? peso : Math.max(...F.map((f) => f.dati.length))) > lim) { A.pdfStato = "Troppo pesante: alleggerisco le foto…"; aggiorna(); F = await costruisci(true); peso = F.reduce((s2, f) => s2 + f.dati.length, 0); alleggerito = true; }
      const blob = unico ? new Blob([F[0].dati], { type: "application/pdf" }) : zipStore(F, "application/zip"), nome = unico ? F[0].nome : `Per il portale - ${nomeFile(p.titolo)} - ${oggi}.zip`;
      if (unico) await addDoc({ id: nuovoId(), pid: p.id, nome, mime: "application/pdf", size: blob.size, blob, creato: Date.now(), escluso: true, cat: "Corrispondenza ed enti" });
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = nome; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
      const max = Math.max(...F.map((f) => f.dati.length));
      A.pdfStato = ""; A.pdfFatto = `✅ ${unico ? "PDF unico" : F.length + " file numerati (ZIP)"} · ${MB(unico ? peso : max)}${unico ? "" : " il più pesante"}${alleggerito ? " · foto alleggerite" : ""}${lim && (unico ? peso : max) > lim ? " · ⚠️ ancora sopra il limite: togli qualche documento o dividili" : ""}`;
      window.__ultimoPdf = { n: F.length, nomi: F.map((f) => f.nome), peso, alleggerito };
      caricaDocs(p.id);
    } catch (e) { A.pdfStato = ""; A.errore = "Non sono riuscito a creare il PDF" + (/encrypt|password/i.test(e.message) ? ": un PDF è protetto da password." : "."); aggiorna(); }
  }
  function pannelloPdf(p) {
    const V = vociPortale(p); if (!A.pdfSel) A.pdfSel = V.map((v) => v.k);
    const ord = [...A.pdfSel.map((k) => V.find((v) => v.k === k)).filter(Boolean), ...V.filter((v) => !A.pdfSel.includes(v.k))];
    return `<div class="ass-docs ass-fald"><div class="ass-fald-top"><button class="mini" data-ass-pdfchiudi>← Faldone</button><b>📎 PDF per il portale</b></div>
      <small class="ass-nota">Scegli i documenti e l'ordine. Le foto vengono alleggerite; i PDF restano come sono. Tutto sul telefono, gratis.</small>
      ${ord.map((v) => { const on = A.pdfSel.includes(v.k), pos = A.pdfSel.indexOf(v.k); return `<div class="ass-doc"><label class="ass-pdfv"><input type="checkbox" data-pdfv="${v.k}"${on ? " checked" : ""}> ${on ? `<b>${pos + 1}.</b> ` : ""}${v.tipo === "m" ? "📄" : /pdf/.test(v.d.mime) ? "📕" : "🖼️"} ${esc(v.nome)}</label>${on ? `<span class="ass-fbtn"><button class="mini" data-pdfsu="${v.k}" aria-label="Su">↑</button><button class="mini" data-pdfgiu="${v.k}" aria-label="Giù">↓</button></span>` : ""}</div>`; }).join("") || `<p class="ass-nota">Nel faldone non ci sono ancora PDF, foto o elaborati.</p>`}
      <label class="ass-campo"><small>Come</small><select id="ass-pdfmodo"><option value="unico"${A.pdfModo !== "separati" ? " selected" : ""}>Un solo PDF</option><option value="separati"${A.pdfModo === "separati" ? " selected" : ""}>File separati numerati (01_, 02_…) in uno ZIP</option></select></label>
      <label class="ass-campo"><small>Limite del portale</small><select id="ass-pdflim">${[["0", "Nessun limite"], ["2", "2 MB"], ["5", "5 MB"], ["10", "10 MB"], ["20", "20 MB"]].map(([v, l]) => `<option value="${v}"${String(A.pdfLim || "0") === v ? " selected" : ""}>${l}</option>`).join("")}</select></label>
      ${A.pdfStato ? `<p class="ass-nota">⏳ ${esc(A.pdfStato)}</p>` : `<button class="pop-btn" data-ass-pdfvai>📎 Crea il PDF</button>`}${A.pdfFatto ? `<p class="ass-nota">${esc(A.pdfFatto)}</p>` : ""}</div>`;
  }
  function renderFaldone(p) {
    if (A.stileEd) return editorStile();
    if (A.pdfMix) return pannelloPdf(p);
    if (A.gate) return pannelloGate(p) + (A.vediDoc != null ? vistaDoc(p, A.vediDoc) : "");
    if (A.vediDoc != null) { const v = vistaDoc(p, A.vediDoc); if (v) return v; }
    const D = A.docs[p.id] || [], P = prodotti(p.id), C = checklistDoc(p), sw = softwareTeam(p), gruppi = {};
    D.forEach((d) => { (gruppi[catDa(d)] = gruppi[catDa(d)] || []).push(d); });
    const ic = (d) => /pdf/.test(d.mime) ? "📄" : /word/.test(d.mime) ? "📝" : /^image/.test(d.mime) ? "🖼️" : "🧰";
    const mancano = C.filter((c) => c.st === "manca");
    let h = `<div class="ass-docs ass-fald"><div class="ass-fald-top"><b>📁 Faldone</b><small>${D.length} caricat${D.length === 1 ? "o" : "i"} · ${P.length} preparat${P.length === 1 ? "o" : "i"}${C.length ? ` · ${mancano.length} manca${mancano.length === 1 ? "" : "no"}` : ""}</small>${D.length || P.length ? `<button class="mini" data-ass-zip>⬇️ Scarica tutto (ZIP)</button>` : ""}<button class="mini" data-ass-pdfmix>📎 PDF per il portale</button><button class="mini" data-ass-stile>🎨 ${get("ass_stile", null) ? "Carta intestata" : "Imposta la carta intestata"}</button></div>`;
    if (C.length) h += `<details class="ass-fsez" open><summary>📋 Cosa serve <small>${C.length - mancano.length}/${C.length}</small></summary>${C.map((c) => `<button class="ass-chk ass-chk-${c.st}" data-ass-chk="${esc(c.k)}">${c.st === "ok" ? "✅" : c.st === "studio" ? "📄" : "❌"} <span>${esc(c.t)}</span><small>${c.st === "ok" ? (c.man ? "c'è" : "trovato tra i caricati") : c.st === "studio" ? "lo prepara lo Studio" : "manca"}</small></button>`).join("")}
      ${mancano.length ? `<button class="mini ass-si" data-ass-chiedidoc>📨 Messaggio al cliente con ciò che manca</button>` : ""}<small class="ass-nota">Dalle guide dei documenti in corso. Tocca una voce per cambiarla: ❌ manca → ✅ c'è → 📄 lo prepara lo Studio.</small></details>`;
    h += bloccoObiettivo(p) + bloccoStrat(p) + bloccoCkn(p) + bloccoFunz(p) + bloccoCliente(p);
    h += bloccoParcella(p);
    h += `<details class="ass-fsez" open><summary>📥 Caricati da te <small>${D.length}</small></summary>${Object.keys(gruppi).sort((a, b) => CAT_DOC.indexOf(a) - CAT_DOC.indexOf(b)).map((g) => `<div class="ass-fgr"><small class="ass-fcat">${esc(g)}</small>${gruppi[g].map((d) => `<div class="ass-doc"><span>${ic(d)} ${esc(d.nome)} <small>${MB(d.size)}${d.sw ? " · " + esc(d.sw) : ""}${d.priv ? " · 🔒 solo telefono" : ""}${d.escluso && !d.priv ? " · non letto dall'IA" : ""}</small>
        <select class="ass-fsel" data-docat="${d.id}" aria-label="Categoria">${CAT_DOC.map((c) => `<option${c === catDa(d) ? " selected" : ""}>${c}</option>`).join("")}</select>${catDa(d) === "Da software" ? `<select class="ass-fsel" data-dosw="${d.id}" aria-label="Software"><option value="">Quale software?</option>${sw.map((x) => `<option${x.sw === d.sw ? " selected" : ""}>${esc(x.sw)}</option>`).join("")}</select>` : ""}</span>
        <span class="ass-fbtn">${/^image\/|pdf/.test(d.mime || "") || /\.(pdf|jpe?g|png|webp|gif)$/i.test(d.nome || "") ? `<button class="mini" data-vis-doc="${d.id}" aria-label="Apri e ingrandisci" title="Apri e ingrandisci">👁 Apri</button>` : ""}${/\.ifc$/i.test(d.nome || "") ? `<button class="mini ass-si" data-bim-doc="${d.id}" title="Apri il modello 3D">🧊 3D</button>` : ""}<button class="mini" data-ass-docget="${d.id}" aria-label="Scarica">⬇️</button>${/pdf/.test(d.mime) && !d.compilato && !d.firma ? `<button class="mini" data-ass-compila="${d.id}" title="Compila il modulo con i dati della pratica">📝</button>` : ""}${/^image\/|pdf/.test(d.mime) ? `<button class="mini" data-ass-dococr="${d.id}" title="Leggi i dati dalla foto">🔎</button>` : ""}<button class="mini" data-ass-docdel="${d.id}" aria-label="Rimuovi">✕</button></span></div>`).join("")}</div>`).join("") || `<p class="ass-nota">Nessun documento caricato.</p>`}
      <label class="mini ass-imp">＋ PDF o foto (li legge l'assistente)<input type="file" accept="application/pdf,image/*,.ifc" multiple id="ass-file" hidden></label>
      <button class="mini ass-imp" data-scanner="${p.id}">📷 Scansiona un foglio (angoli, raddrizza, PDF)</button>
      <label class="mini ass-imp">＋ File dai software (PriMus, TerMus, CAD, Excel, XML…)<input type="file" multiple id="ass-file-sw" hidden></label>
      <small class="ass-nota">PDF e foto vengono letti dall'assistente a ogni domanda (max 15 MB). I file dei software restano nel faldone e nello ZIP. 📝 accanto a un modulo PDF compilabile del Comune (CILA, SCIA, agibilità…) lo riempie con i dati della pratica.</small>${A.modStato && D.some((x) => x.id === A.modStato.id) ? `<p class="ass-nota ass-modstato">${esc(A.modStato.t)}</p>` : ""}</details>`;
    h += `<details class="ass-fsez" open><summary>📄 Preparati dallo Studio <small>${P.length}</small></summary>${A.coda.map((j, k) => j.pid === p.id ? `<div class="ass-doc ass-prod ass-incorso"><span><b>🕒 ${esc(j.titolo)}</b><small>in coda</small></span><button class="mini" data-ass-codax="${k}" aria-label="Togli dalla coda">✕</button></div>` : "").join("")}${A.attesa && A.inPratica === p.id && A.docInCorso ? `<div class="ass-doc ass-prod ass-incorso"><span><b>⏳ ${esc(A.docInCorso)}</b><small>${esc(A.passo || "in preparazione…")}</small></span></div>` : ""}${P.map((x) => { const fm = FIGURE.find((y) => y.id === x.m.fig) || {}; return `<div class="ass-doc ass-prod"><span><b>${esc(titoloDoc(x.m))}</b><small>${fm.ic || ""} ${esc(fm.nome || "")}${x.d ? " · " + dataB(x.d) : ""}${x.m.firmato ? " · ✍️ firmato da " + esc(x.m.firmato.chi.join(", ")) : ""}${superato(p, x.m) ? " · ⚠️ da aggiornare" : ""}</small>
        <select class="ass-fsel" data-docst="${x.i}" aria-label="Stato">${Object.entries(STATI_DOC).map(([k, v]) => `<option value="${k}"${(x.m.st || "bozza") === k ? " selected" : ""}>${v}</option>`).join("")}</select></span>
        <span class="ass-fbtn"><button class="mini" data-ass-apridoc="${x.i}" aria-label="Apri">👁</button><button class="mini" data-ass-word="${x.i}" aria-label="Scarica Word">⬇️</button><button class="mini" data-ass-pesce="${x.i}" title="Revisione a mente fresca">🐟</button><button class="mini" data-ass-fdoc="${x.i}" title="Fai firmare col dito">✍️</button>${superato(p, x.m) && (x.m.mid || x.m.az || x.m.sw) ? `<button class="mini" data-ass-rigen="${x.i}" title="Rigenera">🔄</button>` : ""}</span></div>`; }).join("") || `<p class="ass-nota">Ancora nessuno. Li prepari da 🧾 Modelli, con gli strumenti o qui sotto con i software.</p>`}</details>`;
    h += `<details class="ass-fsez"${P.length ? "" : " open"}><summary>🧰 Prepara come con i software dello Studio</summary>
      <label class="ass-campo"><small>Software</small><select id="ass-swsel">${squadra(p).map((id) => { const f = FIGURE.find((y) => y.id === id); return `<optgroup label="${esc(f.ic + " " + f.nome)}">${sw.filter((x) => x.fig === id).map((x) => `<option value="${esc(x.fig + "|" + x.sw)}">${esc(x.sw)}</option>`).join("")}</optgroup>`; }).join("")}</select></label>
      <label class="ass-campo"><small>Cosa ti serve</small><input id="ass-swcosa" type="text" placeholder="es. computo dei lavori del bagno, POS del cantiere, legge 10" autocomplete="off"></label>
      <button class="pop-btn" data-ass-swvai>🧰 Prepara l'elaborato</button>
      <small class="ass-nota">Ogni professionista prepara l'elaborato con la struttura del suo software (sezioni, tabelle, voci da importare) e ti dice cosa completare nel programma: quello ufficiale va generato e firmato con il software originale. Per altri software chiama il collega dalla chat.</small></details></div>`;
    return h;
  }

  // ---------- 📊 contatore delle richieste gratuite (solo sul telefono) ----------
  const oggiK = () => new Date().toISOString().slice(0, 10);
  const fornitore = (m) => /:free$|^openrouter\//.test(m) ? "OpenRouter" : /gemini|gemma/.test(m) ? "Google" : "Groq";
  // conteggio per IA (Google, OpenRouter, Groq): richieste, token, «limite raggiunto»; oggi e questo mese
  const LIMITI = { ...Object.fromEntries(EXTRA.map((x) => [x.nome, x.lim])), OmniRoute: "somma dei piani gratuiti collegati nel suo pannello", Cloudflare: "circa 100 risposte al giorno (10.000 neuroni), dentro il tuo Worker", Google: "dipende dal modello (circa 20 al giorno sui Flash)", OpenRouter: "50 al giorno (1000 dopo la ricarica di 10 $)", Groq: "circa 1000 al giorno per modello", SambaNova: "circa 20 al giorno per modello", Cohere: "circa 1000 al mese", "Z.ai": "modelli Flash gratuiti (limite per minuto)", Tavily: "1000 ricerche web al mese", Jina: "10 milioni di token gratis all'iscrizione" };
  const ICONA = { ...Object.fromEntries(EXTRA.map((x) => [x.nome, x.ic])), OmniRoute: "🔀", Cloudflare: "☁️", Google: "🔵", OpenRouter: "🟣", Groq: "🟠", SambaNova: "🟢", Cohere: "🟤", "Z.ai": "⚫", Tavily: "🌐", Exa: "🧭", Firecrawl: "🔥", Jina: "🔎" };
  function contaUso(modello, stato, tok, forn) {
    const fo = forn || fornitore(modello), tk = +tok || 0;
    const u = get("ass_uso", {}); if (u.g !== oggiK()) { u.g = oggiK(); u.n = 0; u.m = {}; u.q = 0; u.qa = null; u.qf = {}; u.f = {}; u.mt = {}; u.t = 0; }
    u.f = u.f || {}; u.mt = u.mt || {}; const f = (u.f[fo] = u.f[fo] || { n: 0, t: 0, q: 0 });
    u.n++; f.n++; u.t = (u.t || 0) + tk; f.t += tk; u.m[modello] = (u.m[modello] || 0) + 1; u.mt[modello] = (u.mt[modello] || 0) + tk;
    if (stato === 429) { u.q++; f.q++; u.qa = Date.now(); u.qf = u.qf || {}; u.qf[fo] = (u.qf[fo] || 0) + 1; }
    put("ass_uso", u);
    if (window.Registro && stato !== 429) Registro.annota("ia", `Domanda a ${fo} (${modello})${stato && stato !== 200 ? ", esito " + stato : ""}`);
    const mk = oggiK().slice(0, 7), ms = get("ass_uso_mese", {}); if (ms.k !== mk) { ms.k = mk; ms.f = {}; }
    const fm = (ms.f[fo] = ms.f[fo] || { n: 0, t: 0 }); fm.n++; fm.t += tk; put("ass_uso_mese", ms);
    const st = storiaUso(), g = (st[oggiK()] = st[oggiK()] || {}), x = (g[fo] = g[fo] || [0, 0]); x[0]++; x[1] += tk;
    const ks = Object.keys(st).sort(); while (ks.length > 100) delete st[ks.shift()];
    put("ass_uso_storia", st);
  }
  // storico giornaliero per IA: { "2026-12-05": { OpenRouter: [richieste, token] } }, 100 giorni
  function storiaUso() {
    const st = get("ass_uso_storia", null); if (st) return st;
    const u = get("ass_uso", {}), s0 = {}; // primo avvio: parte dai conteggi di oggi già fatti
    if (u.g && u.f) s0[u.g] = Object.fromEntries(Object.entries(u.f).map(([k, v]) => [k, [v.n || 0, v.t || 0]]));
    return s0;
  }
  function somma(st, da, a) { const r = {}; for (const [d, g] of Object.entries(st)) if (d >= da && d <= a) for (const [fo, [n, t]] of Object.entries(g)) { const x = (r[fo] = r[fo] || [0, 0]); x[0] += n; x[1] += t; } return r; }
  const giornoK = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  function inizioSettimana() { const d = new Date(); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return giornoK(d); }
  const usoOggi = () => { const u = get("ass_uso", {}); return u.g === oggiK() ? u : { n: 0, m: {}, q: 0, f: {}, mt: {}, t: 0 }; };
  const nTok = (t) => !t ? "—" : t >= 1e6 ? (t / 1e6).toLocaleString("it-IT", { maximumFractionDigits: 1 }) + " mln" : t >= 1000 ? Math.round(t / 1000).toLocaleString("it-IT") + " mila" : String(t);
  function chipUso() {
    const u = usoOggi();
    return `<button class="mini ass-uso-b${u.q ? " ass-uso-warn" : ""}${A.uso ? " on" : ""}" data-ass-uso aria-label="Consumi delle IA di oggi: ${u.n} richieste${u.q ? ", limite raggiunto" : ""}">${u.q ? "⚠️" : "📊"} ${u.n}</button>`;
  }
  // 🏆 voti delle IA (giro che impara) e testo risparmiato dalle richieste più corte
  function affidabilita() {
    const V = get("ass_voti", {}), nomi = { openrouter: "OpenRouter", groq: "Groq", sambanova: "SambaNova", zai: "Z.ai", cohere: "Cohere", omniroute: "OmniRoute", ...Object.fromEntries(EXTRA.map((x) => [x.id, x.nome])) };
    const R = Object.keys(V).filter((id) => nomi[id]).map((id) => { const L = V[id].filter((x) => Date.now() - x[2] < 7 * 864e5), ok = L.filter((x) => x[0]); return [id, L.length, ok.length, ok.length ? ok.reduce((a, x) => a + x[1], 0) / ok.length : 0]; })
      .filter((r) => r[1]).sort((a, b) => punteggio(b[0]) - punteggio(a[0]));
    const r = get("ass_corto_ris", {}), oggiR = r.g === new Date().toISOString().slice(0, 10) ? r.c : 0, imp = get("ass_impara", true), corto = get("ass_corto", true) !== false;
    return `<div class="ass-probl ass-voti"><b>🏆 Chi risponde meglio (ultimi 7 giorni)</b>${R.length ? R.map(([id, n, ok, ms]) => `<div class="ass-comp"><span>${ICONA[nomi[id]] || "•"} ${esc(nomi[id])}</span><span>${ok} su ${n} riuscite${ok ? " · " + (ms / 1000).toFixed(1).replace(".", ",") + " s" : ""}</span></div>`).join("") : '<small class="ass-nota">Ancora nessun dato: si riempie da solo man mano che le IA rispondono.</small>'}
      <small class="ass-nota">${imp ? "Il giro impara da questi voti: dopo OpenRouter prova prima le IA più affidabili e veloci del momento. I lavori leggeri (giardiniere, traduzioni, scelta dei colleghi) non usano OpenRouter, così le sue richieste restano per pareri e vantaggi." : "Il giro segue l'ordine fisso."}</small>
      <div class="ass-vbtn"><button class="chip${imp ? " on" : ""}" data-ass-imparagiro>🧠 Giro che impara: ${imp ? "sì" : "no"}</button><button class="chip${corto ? " on" : ""}" data-ass-corto>✂️ Richieste più corte: ${corto ? "sì" : "no"}</button></div>
      ${r.tot ? `<small class="ass-nota">✂️ Testo tolto dalle richieste: oggi circa ${nTok(Math.round(oggiR / 4))} token, in tutto ${nTok(Math.round(r.tot / 4))}. Meno testo vuol dire che le richieste gratuite durano di più.</small>` : ""}</div>`;
  }
  function pannelloUso() {
    const u = usoOggi(), ms = get("ass_uso_mese", {}), mese = ms.k === oggiK().slice(0, 7) ? ms.f || {} : {};
    const chiave = { ...Object.fromEntries(EXTRA.map((x) => [x.nome, usaExtra(x)])), OmniRoute: omniURL(), Google: get(K.key, ""), OpenRouter: get(K.okey, ""), Groq: get(K.gkey, ""), SambaNova: get(K.skey, ""), Cohere: get(K.ckey, ""), "Z.ai": get(K.zkey, ""), Tavily: get(K.tkey, ""), Exa: get(K.xkey, ""), Firecrawl: get(K.fkey, ""), Jina: get(K.jkey, "") };
    const st = storiaUso(), oggi = oggiK(), sett = somma(st, inizioSettimana(), oggi), mStor = somma(st, oggi.slice(0, 7) + "-01", oggi);
    const cella = (x) => `<span><b>${x[0]}</b><small>${nTok(x[1])} tok</small></span>`;
    const forn = [...(omniURL() ? ["OmniRoute"] : []), "OpenRouter", "Kilo", "Requesty", "NVIDIA", "Pollinations", "SEA-LION", "Cloudflare", "Groq", "Z.ai", "Cohere", "Tavily", "Exa", "Firecrawl", "Jina", "Google"];
    const righe = `<div class="ass-usot"><div class="ass-usoh"><span></span><span>Oggi</span><span>Settimana</span><span>Mese</span></div>` + forn.map((fo) => { const f = (u.f || {})[fo] || { n: 0, t: 0, q: 0 }, m = mese[fo] || { n: 0, t: 0 }, w = sett[fo] || [0, 0], mm = mStor[fo] || [0, 0];
      const mx = [Math.max(m.n, mm[0]), Math.max(m.t, mm[1])];
      return `<div class="ass-usor"><span><b>${ICONA[fo]} ${fo}</b>${chiave[fo] ? "" : `<small class="ass-manca">${fo === "OmniRoute" ? "non impostato" : "senza chiave"}</small>`}${f.q ? `<small class="ass-uso-warn">⚠️ limite ${f.q}×</small>` : ""}</span>${cella([f.n, f.t])}${cella([Math.max(w[0], f.n), Math.max(w[1], f.t)])}${cella(mx)}</div>`; }).join("") + `</div>
      <details><summary>Limiti gratuiti di ogni IA</summary>${forn.map((fo) => `<div class="ass-comp"><span>${ICONA[fo]} ${fo}</span><span>${LIMITI[fo]}</span></div>`).join("")}</details>`;
    const giorni = []; for (let i = 6; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); const k = giornoK(d), g = st[k] || {}; giorni.push([d.toLocaleDateString("it-IT", { weekday: "short", day: "numeric" }), Object.values(g).reduce((a, x) => a + x[0], 0), g]); }
    const max = Math.max(1, ...giorni.map((g) => g[1]));
    const andamento = `<div class="ass-usog"><b>Ultimi 7 giorni</b>${giorni.map(([n, tot, g]) => `<div class="ass-usob"><span>${n}</span><span class="ass-usobar">${forn.map((fo) => (g[fo] || [0])[0] ? `<i style="width:${((g[fo][0] / max) * 100).toFixed(1)}%" class="u-${fo.toLowerCase()}" title="${fo}: ${g[fo][0]}"></i>` : "").join("")}</span><span>${tot}</span></div>`).join("")}<small class="ass-nota">${forn.map((fo) => `<i class="u-dot u-${fo.toLowerCase()}"></i>${fo}`).join(" ")}</small></div>`;
    const attive = forn.filter((fo) => !["Google", "Tavily", "Jina"].includes(fo) && chiave[fo]);
    const ordine = `<p class="ass-nota">🔁 Ordine: ${get("ass_ordine", "riserve") === "riserve" ? `prima le gratuite (${attive.join(" → ") || "nessuna chiave di riserva"}), <b>Google per ultima</b>, anche nei lavori con ricerca web: ${haCercaWeb() ? "l'app cerca prima sul web gratis (Tavily, Jina) e passa le fonti alle IA gratuite" : "⚠️ per ora senza chiave Tavily o Jina quei lavori vanno a Google: mettile nel pannello 🔑"}. Solo le domande con documenti allegati vanno subito a Google, perché solo lei sa leggerli.` : "prima Google, le altre quando Google finisce (lo cambi nel pannello 🔑)."}</p>`;
    const mod = Object.entries(u.m || {}).sort((a, b) => b[1] - a[1]);
    return `<div class="ass-docs ass-usobox"><b>📊 Consumi delle IA</b><button class="mini ass-usox" data-ass-uso aria-label="Chiudi">✕</button>
      <p>Oggi <b>${u.n}</b> richieste e <b>${nTok(u.t)}</b> token da questo telefono.${u.q ? ` <b>⚠️ ${u.q} volte un'IA ha risposto «limite raggiunto»</b> (l'ultima alle ${new Date(u.qa).toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" })}): l'app passa da sola al modello successivo e all'IA seguente.` : ""}</p>
      ${ordine}${righe}${andamento}${affidabilita()}
      ${(() => { const P = get("ass_problemi", []).filter((x) => Date.now() - x.d < 7 * 864e5); return `<div class="ass-probl"><b>⚠️ Lavori automatici non riusciti</b>${P.length ? P.slice(0, 8).map((x) => `<div class="ass-comp"><span>${esc(x.dove)}</span><span><small>${new Date(x.d).toLocaleString("it-IT", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })} · ${esc(x.msg)}</small>${window.Regia ? (() => { const g = window.Regia.diagnosi(x.msg); return `<small class="ass-nota">🩺 ${esc(g.causa)} ${esc(g.rimedio)}</small>`; })() : ""}</span></div>`).join("") + `<button class="mini" data-ass-problx>Ho visto, svuota</button>` : `<p class="ass-nota">Nessun problema negli ultimi 7 giorni: avvisi, vantaggi, giardiniere e studio quotidiano sono andati a buon fine.</p>`}</div>`; })()}
      <button class="chip${get("ass_doppio", true) ? " on" : ""}" data-ass-doppio title="Una seconda IA, diversa dalla prima, ricontrolla avvisi e vantaggi prima che arrivino a te (1 richiesta in più per ogni avviso)">🔍 Doppio controllo automatico: ${get("ass_doppio", true) ? "sì" : "no"}</button>
      <button class="chip${get("ass_strati", true) ? " on" : ""}" data-ass-strati title="Nelle pratiche lunghe i messaggi vecchi diventano riassunti brevi e l'app ritrova da sola i passaggi vecchi che servono: i tecnici non dimenticano l'inizio e si consuma meno (1 richiesta leggera ogni 20 messaggi)">🧱 Memoria a strati: ${get("ass_strati", true) ? "sì" : "no"}</button>
      <button class="chip${get("ass_parere", true) ? " on" : ""}" data-ass-parere title="Le risposte in chat con norme, importi o scadenze, e i documenti, le ricontrolla da sola un'altra IA (1 richiesta in più per risposta)">🔍 Secondo parere in chat: ${get("ass_parere", true) ? "sì" : "no"}</button>
      ${consumiPerTecnico()}
      ${mod.length ? `<details><summary>Per modello (oggi)</summary>${mod.map(([m, n]) => `<div class="ass-comp"><span>${esc(m.replace(/:free$/, ""))}</span><span>${n} · ${nTok((u.mt || {})[m])} token</span></div>`).join("")}</details>` : ""}
      ${(() => { let n = 0; try { for (const k of Object.keys(localStorage)) n += (localStorage.getItem(k) || "").length + k.length; } catch (e) {} const mb = n * 2 / 1048576, pc = Math.min(100, Math.round(mb / 5 * 100)); return `<p>💾 Memoria dell'app sul telefono: circa ${mb.toFixed(1)} MB su 5 (${pc}%)${pc >= 70 ? " — <b>quasi piena: fai la copia di sicurezza e archivia le pratiche chiuse</b>" : ""}. I documenti e le foto del Faldone stanno a parte e non contano qui.</p>`; })()}
      <small class="ass-nota">Token = pezzetti di testo letti e scritti dall'IA (domanda, documenti della pratica e risposta). Sui piani gratuiti conta soprattutto il numero di richieste. Consumano di più: 🤝 riunione (3-6 richieste), colloquio, scaletta + documento (2), 🐟 revisione a più occhi (1 per revisore). La settimana parte dal lunedì, il mese dal primo del mese. I conteggi sono di questo telefono.</small></div>`;
  }
  // ---------- ✍️ istruzioni personali del titolare, per professionista e per tutto lo Studio ----------
  const istrPers = () => get("ass_istrpers", {});
  const istrPersDi = (f) => { const I = istrPers(), a = (I._studio || "").trim(), b = (I[f.id] || "").trim(); return a || b ? `\n\n=== ISTRUZIONI DEL TITOLARE DELLO STUDIO (seguile sempre, salvo che violino le regole professionali) ===${a ? "\nPer tutto lo studio: " + a : ""}${b ? "\nPer te: " + b : ""}` : ""; };
  // ---------- ⏱️ tempo dedicato alla pratica ----------
  const minTempo = (p) => { const T = p.tempo || {}; return Math.round(((T.ms || 0) + (T.on ? Date.now() - T.on : 0)) / 60000); };
  const fmtMin = (m) => m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")} min` : `${m} min`;
  function avviaFerma(p) { const T = (p.tempo = p.tempo || { ms: 0, s: [] }); if (T.on) { const d = Date.now() - T.on; T.ms = (T.ms || 0) + d; (T.s = T.s || []).push({ i: T.on, d }); T.s = T.s.slice(-200); T.on = null; } else { PR.forEach((q) => { if (q !== p && q.tempo && q.tempo.on) avviaFerma(q); }); T.on = Date.now(); } salvaLista(); }
  // ---------- ⚖️ controllo conflitti: il cliente compare in altre pratiche (come controparte o altro)? ----------
  function conflitti(p) {
    const c = cliente(p.cliente); if (!c || !c.nome || normN(c.nome).length < 6) return [];
    const nm = normN(c.nome), parti = nm.split(" ").filter((w) => w.length > 2), inv = parti.slice().reverse().join(" "), out = [];
    PR.forEach((q) => { if (q.id === p.id || q.cliente === p.cliente) return;
      const testo = normN([q.titolo, q.note, (q.fatti || []).map((x) => x.t).join(" "), JSON.stringify(q.moduli || {}), msgsDi(q.id).filter((m) => m.r === "u").map((m) => m.t).join(" ")].join(" "));
      if (testo.includes(nm) || (parti.length > 1 && testo.includes(inv))) out.push({ pid: q.id, titolo: q.titolo, di: (cliente(q.cliente) || {}).nome || "" }); });
    return out.slice(0, 5);
  }

  // ---------- 🔎 RICERCA UNICA in tutto lo Studio (solo sul telefono: niente viene inviato) ----------
  let TUTTI_DOCS = null, caricoDocs = false;
  async function caricaTuttiDocs() { if (caricoDocs) return; caricoDocs = true; try { TUTTI_DOCS = ((await tx("readonly", (st) => st.getAll())) || []).map((d) => ({ id: d.id, pid: d.pid, nome: d.nome, cat: d.cat, sw: d.sw, mime: d.mime })); } catch (e) { TUTTI_DOCS = []; } caricoDocs = false; aggiorna(); if (window.__rifaiCercaNotizie) window.__rifaiCercaNotizie(); }
  const nQ = (t) => normQ(t).replace(/\s+/g, " ");
  function estratto(testo, parole) { const t = String(testo || "").replace(/\s+/g, " "), n = nQ(t); let i = -1; for (const w of parole) { const k = n.indexOf(w); if (k >= 0 && (i < 0 || k < i)) i = k; } const a = Math.max(0, i - 50), pezzo = (a ? "…" : "") + t.slice(a, a + 150) + (t.length > a + 150 ? "…" : ""); let h = esc(pezzo); parole.forEach((w) => { if (w.length < 2) return; const rx = new RegExp("(" + w.split("").map((ch) => ch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("[\\u0300-\\u036f]?") + ")", "ig"); h = h.replace(rx, "<mark>$1</mark>"); }); return h; }
  function cercaStudio(q) {
    const parole = nQ(q).split(" ").filter((w) => w.length >= 2); if (!parole.length) return [];
    const ok = (t) => { const n = nQ(t); return parole.every((w) => n.includes(w)); }, R = [];
    const aggiungi = (gruppo, ic, titolo, sotto, testo, key, d) => R.push({ gruppo, ic, titolo, sotto, html: estratto(testo, parole), key, d: d || 0 });
    CL.forEach((c) => { const t = [c.nome, c.cf, c.piva, c.tel, c.email, c.pec, residenza(c), c.note, (c.profilo || []).map((x) => x.t).join(" ")].filter(Boolean).join(" · "); if (ok(t)) aggiungi("Clienti", "👤", c.nome || "Cliente", `${PR.filter((p) => p.cliente === c.id).length} pratiche`, t, "cli:" + c.id); });
    PR.forEach((p) => { const cl = cliente(p.cliente), im = p.imm || {}, f = FIGURE.find((x) => x.id === p.fig) || {};
      const t = [p.titolo, cl && cl.nome, im.indirizzo, im.comune, im.foglio && "foglio " + im.foglio, im.particella && "particella " + im.particella, p.note, (p.fatti || []).map((x) => x.t).join(" · "), (p.compiti || []).map((x) => x.t).join(" · "), (p.decisioni || []).map((x) => x.t + (x.scelta ? " " + x.scelta : "")).join(" · ")].filter(Boolean).join(" · ");
      if (ok(t)) aggiungi("Pratiche", f.ic || "📁", p.titolo, `${p.stato === "aperta" ? "in corso" : "archiviata"}${cl ? " · " + cl.nome : ""}`, t, "pr:" + p.id, p.agg);
      msgsDi(p.id).forEach((m, i) => { if (m.r === "v" || !m.t || typeof m.t !== "string") return; const d = m.d || 0;
        if (eDoc(m)) { if (ok(titoloDoc(m) + " " + m.t)) aggiungi("Elaborati", "📄", titoloDoc(m).replace(/^\S+\s/, ""), `${p.titolo} · ${STATI_DOC[m.st || "bozza"]}`, m.t, `el:${p.id}:${i}`, d); }
        else if (ok(m.t)) aggiungi("Conversazioni", m.r === "u" ? "🙋" : (FIGURE.find((x) => x.id === m.fig) || {}).ic || "💬", m.r === "u" ? "Tu" : nomeFig(m.fig || p.fig), p.titolo, m.t, `msg:${p.id}:${i}`, d); }); });
    (TUTTI_DOCS || []).forEach((d) => { const p = pratica(d.pid); if (!p) return; const t = [d.nome, d.cat, d.sw].filter(Boolean).join(" · "); if (ok(t)) aggiungi("File nel faldone", /pdf/.test(d.mime) ? "📕" : /^image/.test(d.mime) ? "🖼️" : "🧰", d.nome, `${p.titolo}${d.cat ? " · " + d.cat : ""}`, t, `file:${p.id}:${d.id}`); });
    get("ass_appreso", []).forEach((x) => { if (ok(x.t + " " + (x.fonte || "") + " " + (x.arg || ""))) aggiungi("Quello che hai studiato", "🧠", x.arg || "Studio", x.fonte || "", x.t, "pr:" + x.pid, x.d); });
    get("ass_lezioni", []).forEach((x) => { if (ok(x.t)) aggiungi("Esperienza dello Studio", "📚", "Lezione imparata", (pratica(x.pid) || {}).titolo || "", x.t, x.pid ? "pr:" + x.pid : "", x.d); });
    const ord = ["Clienti", "Pratiche", "Elaborati", "File nel faldone", "Conversazioni", "Quello che hai studiato", "Esperienza dello Studio"];
    return R.sort((a, b) => ord.indexOf(a.gruppo) - ord.indexOf(b.gruppo) || b.d - a.d);
  }
  function apriRisultato(key) {
    const [tp, a, b] = String(key || "").split(":"); if (!tp) return;
    A.acc = false; A.imparare = false; A.rubrica = false; A.calcoli = false; A.incassi = false; A.agenda = false; A.cerca = ""; A.modulo = null; A.vediDoc = null; A.stileEd = false; A.pdfMix = false; A.gate = null;
    A.bacheca = false; A.uso = false;
    if (tp === "cli") { A.aperta = null; A.rubrica = true; A.cliEdit = a; }
    else { const p = pratica(a); if (!p) return; A.homeFig = A.fig; A.aperta = p.id; A.fig = p.fig; caricaDocs(p.id);
      if (tp === "el") { A.ptab = "doc"; A.vediDoc = +b; } else if (tp === "file") { A.ptab = "doc"; } else { A.ptab = "chat"; } }
    if (window.vaiTab) window.vaiTab("studio"); aggiorna(); window.scrollTo(0, 0);
    if (tp === "msg") setTimeout(() => { const el = document.querySelector(`.ass-a[data-mi="${b}"], .ass-u[data-mi="${b}"]`) || [...document.querySelectorAll(".ass-chat > .ass-a, .ass-chat > .ass-u")][+b]; if (el) { el.scrollIntoView({ block: "center" }); el.classList.add("ass-trovato"); setTimeout(() => el.classList.remove("ass-trovato"), 2500); } }, 120);
  }
  window.cercaStudio = (q) => { if (TUTTI_DOCS === null) caricaTuttiDocs(); return cercaStudio(q); };
  window.apriRisultatoStudio = apriRisultato;
  window.cercaInStudio = (q) => { A.aperta = null; A.acc = false; A.rubrica = false; A.calcoli = false; A.incassi = false; A.agenda = false; A.cerca = q; if (window.vaiTab) window.vaiTab("studio"); aggiorna(); window.scrollTo(0, 0); };
  function pannelloCerca() {
    const q = A.cerca || ""; if (nQ(q).length < 2) return "";
    if (TUTTI_DOCS === null) caricaTuttiDocs();
    const R = cercaStudio(q), gruppi = {}; R.forEach((r) => (gruppi[r.gruppo] = gruppi[r.gruppo] || []).push(r));
    return `<div class="ass-cerca-ris">${R.length ? Object.entries(gruppi).map(([g, L]) => `<div class="ass-cr-g"><b>${esc(g)} <small>${L.length}</small></b>${L.slice(0, A.cercaTutti === g ? 60 : 6).map((r) => `<button class="ass-cr" data-ass-ris="${esc(r.key)}"><span class="ass-cr-ic">${r.ic}</span><span><b>${esc(r.titolo)}</b>${r.sotto ? `<small>${esc(r.sotto)}</small>` : ""}<em>${r.html}</em></span></button>`).join("")}${L.length > 6 && A.cercaTutti !== g ? `<button class="mini" data-ass-crtutti="${esc(g)}">Mostra tutti (${L.length})</button>` : ""}</div>`).join("") : `<p class="ass-nota">Nessun risultato per «${esc(q)}» in clienti, pratiche, elaborati, file e conversazioni.</p>`}<small class="ass-nota">La ricerca avviene solo sul telefono: niente viene inviato.</small></div>`;
  }

  // ---------- 💬 FRASI PRONTE per i clienti (variabili riempite dalla pratica) ----------
  const FRASI_BASE = [
    { id: "doc", t: "📄 Richiesta documenti", testo: "Gentile {nome},\nper andare avanti con la pratica «{pratica}» ci servono questi documenti:\n{mancanti}\nPuò inviarli anche come foto leggibili. Grazie,\n{tecnico}" },
    { id: "conf", t: "📅 Conferma appuntamento", testo: "Gentile {nome},\nle confermo l'appuntamento di {appuntamento} per la pratica «{pratica}». Per qualsiasi cambio mi scriva pure.\nCordiali saluti,\n{tecnico}" },
    { id: "prom", t: "⏰ Promemoria appuntamento", testo: "Gentile {nome}, le ricordo l'appuntamento di {appuntamento}. Se possibile porti con sé:\n{mancanti}\nA presto,\n{tecnico}" },
    { id: "prev", t: "💶 Invio preventivo", testo: "Gentile {nome},\nin allegato il preventivo per «{pratica}». Resto a disposizione per chiarimenti; se è d'accordo, mi basta una sua conferma scritta per iniziare.\nCordiali saluti,\n{tecnico}" },
    { id: "soll", t: "🔔 Sollecito cortese di pagamento", testo: "Gentile {nome},\nle ricordo con cortesia il saldo relativo a «{pratica}»{importo}. Se ha già provveduto, non tenga conto di questo messaggio.\nGrazie,\n{tecnico}" },
    { id: "pres", t: "📤 Pratica presentata", testo: "Gentile {nome},\nla pratica «{pratica}» è stata presentata il [data] (protocollo [numero]). Le farò sapere appena l'ente risponde.\nCordiali saluti,\n{tecnico}" },
    { id: "acc", t: "🔑 Accesso per il sopralluogo", testo: "Gentile {nome},\nper il sopralluogo in {immobile} avrei bisogno di accedere a tutti i locali, compresi cantina, sottotetto e balconi. Mi conferma che il giorno dell'appuntamento sarà presente lei o una persona di fiducia?\nGrazie,\n{tecnico}" },
    { id: "fine", t: "🙏 Pratica conclusa", testo: "Gentile {nome},\nla pratica «{pratica}» è conclusa: le invio la documentazione finale. Grazie per la fiducia.\nUn cordiale saluto,\n{tecnico}" },
  ];
  const frasiTutte = () => [...FRASI_BASE, ...get("ass_frasi", []).map((x, k) => ({ ...x, id: "u" + k, mia: true }))];
  function riempiFrase(testo, p) {
    const cl = cliente(p.cliente) || {}, t = tecnico(), im = p.imm || {}, man = checklistDoc(p).filter((c) => c.st === "manca").map((c) => "- " + c.t), app = (p.compiti || []).filter((c) => c.app && !c.ok && c.d).sort((a, b) => (a.d + (a.h || "")).localeCompare(b.d + (b.h || "")))[0];
    const st = get("ass_stile", {}) || {}, k = typeof contiPratica === "function" ? contiPratica(p) : null;
    return String(testo).replace(/\{nome\}/g, cl.nome || "cliente").replace(/\{pratica\}/g, p.titolo).replace(/\{tecnico\}/g, [t.titolo, t.nome].filter(Boolean).join(" ") || st.nome || "lo Studio")
      .replace(/\{mancanti\}/g, man.length ? man.slice(0, 8).join("\n") : "- [documenti da indicare]").replace(/\{immobile\}/g, [im.indirizzo, im.comune].filter(Boolean).join(", ") || "[indirizzo dell'immobile]")
      .replace(/\{appuntamento\}/g, app ? new Date(app.d + "T" + (app.h || "09:00")).toLocaleString("it-IT", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }) : "[giorno e ora]")
      .replace(/\{importo\}/g, k && k.resta > 0 ? ` (restano ${eur(k.resta)})` : "");
  }
  function pannelloFrasi(p) {
    const F = frasiTutte(), sel = F.find((x) => x.id === A.frase), cl = cliente(p.cliente) || {};
    if (A.fraseNuova) return `<div class="ass-docs ass-frasi"><b>＋ Nuova frase</b><label class="ass-campo"><small>Titolo</small><input id="ass-fr-t" placeholder="es. Richiesta APE"></label><label class="ass-campo"><small>Testo</small><textarea id="ass-fr-x" rows="6" placeholder="Gentile {nome}, …"></textarea></label><small class="ass-nota">Puoi usare: {nome} {pratica} {tecnico} {immobile} {mancanti} {appuntamento} {importo}</small><div class="ass-vbtn"><button class="pop-btn" data-ass-frsalva>💾 Salva</button><button class="mini" data-ass-frannulla>Annulla</button></div></div>`;
    return `<div class="ass-docs ass-frasi"><div class="ass-fald-top"><b>💬 Frasi pronte</b><button class="mini" data-ass-frasi>Chiudi</button></div>
      <div class="ass-fig ass-fr-l">${F.map((x) => `<button class="chip${A.frase === x.id ? " on" : ""}" data-ass-frase="${x.id}">${esc(x.t)}</button>`).join("")}<button class="chip" data-ass-frnuova>＋ Mia frase</button></div>
      ${sel ? `<textarea id="ass-fr-testo" rows="9">${esc(riempiFrase(sel.testo, p))}</textarea><div class="ass-vbtn"><button class="mini ass-si" data-ass-frinvia="wa">WhatsApp${cl.tel ? "" : " (scegli tu il contatto)"}</button><button class="mini" data-ass-frinvia="mail">Email</button><button class="mini" data-ass-frinvia="copia">Copia</button>${sel.mia ? `<button class="mini" data-ass-frdel="${sel.id}">🗑 Elimina frase</button>` : ""}</div><small class="ass-nota">Puoi modificare il testo prima di inviarlo. Le parti tra [ ] vanno completate.</small>` : `<small class="ass-nota">Scegli una frase: nome, pratica, documenti che mancano e appuntamento si riempiono da soli.</small>`}</div>`;
  }
  const telWa = (tel) => { let n = String(tel || "").replace(/[^\d+]/g, ""); if (!n) return ""; if (n.startsWith("+")) n = n.slice(1); else if (n.startsWith("00")) n = n.slice(2); else if (/^3\d{8,9}$/.test(n)) n = "39" + n; return n; };
  function inviaTesto(modo, testo, cl, oggetto) {
    if (modo === "copia") { navigator.clipboard && navigator.clipboard.writeText(testo); return; }
    if (modo === "mail") { location.href = `mailto:${cl.email || ""}?subject=${encodeURIComponent(oggetto || "Pratica")}&body=${encodeURIComponent(testo)}`; return; }
    window.open(`https://wa.me/${telWa(cl.tel)}?text=${encodeURIComponent(testo)}`, "_blank", "noopener");
  }

  // ---------- 🗺️ MAPPA catastale (mappa.js): dalla pratica o libera dallo Studio ----------
  window.correggiDettatura = (t) => correggiDettatura(t);
  // 📍 IL LUOGO DELLA PRATICA (motore delle mappe, docs/geo.js): vincoli, rischi, fasce di rispetto, zona sismica e climatica, con le fonti.
  // Si raccoglie da solo quando la pratica ha il punto o foglio e particella; i tecnici lo leggono senza coordinate (luogoIA).
  const luogoIn = {}, luogoKo = {}, luogoRifai = {};
  // la scheda vale solo per il punto da cui è stata raccolta: se cambia particella o punto, è scaduta
  const chiaveLuogo = (p) => { const im = (p && p.imm) || {}; return im.coord && im.coord.length === 2 ? `${(+im.coord[0]).toFixed(5)},${(+im.coord[1]).toFixed(5)}` : [im.comune, im.sezione, im.foglio, im.particella].map((x) => String(x || "").trim().toLowerCase()).join("|"); };
  const luogoGiusto = (p) => !!(p && p.luogo && p.luogo.chiave === chiaveLuogo(p));
  const luogoFresco = (p) => !!(luogoGiusto(p) && window.Geo && p.luogo.v === window.Geo.VERSIONE && Date.now() - (p.luogo.d || 0) < 30 * 864e5);
  async function puntoPratica(p) {
    const im = (p && p.imm) || {};
    if (im.coord && im.coord.length === 2 && isFinite(+im.coord[0])) return { la: +im.coord[0], lo: +im.coord[1] };
    if (window.Mappa && window.Mappa.centroParticella && im.comune && im.foglio && im.particella) { try { const c = await window.Mappa.centroParticella(im.comune, im.foglio, im.particella, im.sezione || ""); if (c && isFinite(c[0])) return { la: +c[0], lo: +c[1] }; } catch (e) { /* comune non ancora pronto */ } }
    return null;
  }
  const haPunto = (p) => { const im = (p && p.imm) || {}; return !!((im.coord && im.coord.length === 2) || (im.comune && im.foglio && im.particella)); };
  async function aggiornaLuogo(p, forza) {
    if (p && luogoIn[p.id] && forza) luogoRifai[p.id] = true; // il punto è cambiato mentre cercavo: rifaccio alla fine
    if (!p || !window.Geo || luogoIn[p.id]) return p && p.luogo;
    if (!forza && (luogoFresco(p) || Date.now() - (luogoKo[p.id] || 0) < 6e5)) return p.luogo;
    luogoIn[p.id] = true; if (A.aperta === p.id) aggiorna(); const chiave = chiaveLuogo(p);
    try {
      const pt = await puntoPratica(p); if (!pt) { luogoKo[p.id] = Date.now(); return p.luogo; }
      const im = p.imm || {}, cs = window.Mappa && window.Mappa.comuneEsigla ? await window.Mappa.comuneEsigla(im.comune || "") : [im.comune || "", ""];
      const S = await window.Geo.scheda({ la: pt.la, lo: pt.lo, comune: cs[0], sigla: cs[1], foglio: im.foglio || "", particella: im.particella || "", superficie: im.supGrafica || 0, omi: im.omi });
      if (!S || !(S.righe || []).some((r) => r.esito !== "errore" && r.g !== "punto")) throw new Error("nessun portale ha risposto");
      const q = pratica(p.id); if (!q) return null;
      if (chiaveLuogo(q) !== chiave) { luogoRifai[p.id] = true; return q.luogo; } // nel frattempo è cambiato il punto: questa scheda non vale
      S.chiave = chiave; q.luogo = S; delete luogoKo[p.id]; salvaLista(); return S;
    } catch (e) { luogoKo[p.id] = Date.now(); return p.luogo; } finally { delete luogoIn[p.id]; if (luogoRifai[p.id]) { delete luogoRifai[p.id]; setTimeout(() => aggiornaLuogo(pratica(p.id), true), 0); } if (A.aperta === p.id) aggiorna(); }
  }
  function luogoIA(p) { return luogoGiusto(p) && window.Geo ? maschera("\n\n" + window.Geo.perIA(p.luogo) + "\nUsa questi dati quando servono (vincoli, distanze, zona sismica, rischi): citali come [Mx] e ricorda che vanno confermati con CDU e certificati.", p.id) : ""; }
  function renderLuogo(p) {
    if (!window.Geo) return "";
    const S = p.luogo, inC = !!luogoIn[p.id], vecchia = S && !luogoGiusto(p);
    if ((!S || vecchia) && !inC && haPunto(p) && Date.now() - (luogoKo[p.id] || 0) > 6e5) setTimeout(() => aggiornaLuogo(pratica(p.id)), 50);
    return `<div class="ass-luogo"><b>📍 Il luogo: vincoli, rischi e fasce di rispetto</b>${vecchia ? `<small class="ass-nota">⚠️ Questa scheda è di un punto diverso da quello attuale della pratica: tocca 🔄 per rifarla. Ai tecnici non la passo.</small>` : ""}${S ? window.Geo.html(S, esc) : `<small class="ass-nota">${inC ? "⏳ Interrogo i portali delle mappe (Regione, ISPRA, INGV, OpenStreetMap)…" : haPunto(p) ? "Non sono riuscito a raccogliere i dati: riprova con 🔄." : "Metti il punto o foglio e particella dalla 🗺️ mappa: poi raccolgo da solo vincoli, rischi e fasce di rispetto."}</small>`}
      <div class="ass-luogo-az">${haPunto(p) ? `<button class="mini" data-ass-luogo-agg${inC ? " disabled" : ""}>${inC ? "⏳ Aggiorno…" : "🔄 Aggiorna"}</button>` : ""}${S ? `<button class="mini" data-ass-luogo-doc>📄 Quadro dei vincoli nel Faldone</button>` : ""}</div></div>`;
  }
  // 🔍 visura e mappa (idea 11): i dati catastali della pratica e la mappa dicono la stessa cosa?
  const ctrlCat = {}, chiaveCat = (p) => { const im = p.imm || {}; return chiaveLuogo(p) + "|" + [im.comune, im.foglio, im.particella, im.mq, im.supGrafica, im.coordDa, im.rilievoGps && im.rilievoGps.d].join("|"); };
  async function controlloCatasto(p) {
    if (!p) return []; const im = p.imm || {}, k = chiaveCat(p); if (ctrlCat[p.id] && ctrlCat[p.id].k === k) return ctrlCat[p.id].R;
    ctrlCat[p.id] = { k, R: null }; const R = [], M = window.Mappa;
    try {
      if (M && M.centroParticella && im.comune && im.foglio && im.particella) { const c = await M.centroParticella(im.comune, im.foglio, im.particella, im.sezione || "").catch(() => null);
        R.push(c ? { e: "no", t: `Foglio ${im.foglio} particella ${im.particella} esiste sulla mappa di ${im.comune}.` } : { e: "si", t: `Non trovo foglio ${im.foglio} particella ${im.particella} sulla mappa di ${im.comune}: numero da controllare in visura (particella soppressa, frazionata o di un'altra sezione?).` }); }
      if (M && M.particellaInPunto && im.coord && im.coord.length === 2) { const x = await M.particellaInPunto(+im.coord[0], +im.coord[1]).catch(() => null);
        if (x && x.particella && im.particella) R.push(x.particella === String(im.particella).trim() && (!im.foglio || x.foglio === String(+im.foglio)) ? { e: "no", t: `Il punto salvato cade proprio nella particella ${x.particella}.` } : { e: "verifica", t: `Il punto salvato${im.coordDa === "gps" ? " col GPS" : ""} cade nel foglio ${x.foglio} particella ${x.particella}, non in quella della pratica (${im.foglio || "?"}/${im.particella}). Controlla quale è giusta.` });
        if (x && x.comune && im.comune && x.comune.toLowerCase() !== String(im.comune).toLowerCase()) R.push({ e: "verifica", t: `Il punto è nel Comune di ${x.comune}, la pratica dice ${im.comune}.` }); }
      const mq = parseFloat(String(im.mq || "").replace(",", ".")), sg = +im.supGrafica || 0;
      if (mq > 0 && sg > 0) { const d = Math.abs(sg - mq) / mq; R.push(d > 0.1 ? { e: "verifica", t: `Superficie: ${mq} m² nei dati della pratica, ≈ ${sg} m² dalla mappa (${Math.round(d * 100)}% di differenza). Oltre il 10% conviene controllare visura e rilievo.` } : { e: "no", t: `Superficie coerente: ${mq} m² nei dati, ≈ ${sg} m² dalla mappa.` }); }
      if (im.rilievoGps && sg) { const d = Math.abs(im.rilievoGps.area - sg) / sg; R.push({ e: d > 0.15 ? "verifica" : "no", t: `Rilievo camminando ≈ ${im.rilievoGps.area} m² contro ≈ ${sg} m² della mappa${d > 0.15 ? `: ${Math.round(d * 100)}% di differenza, da controllare (GPS ±${im.rilievoGps.acc} m)` : ""}.` }); }
    } catch (e) { /* controllo non riuscito: si riprova al prossimo giro */ }
    ctrlCat[p.id] = { k, R }; if (A.aperta === p.id) aggiorna(); return R;
  }
  function renderCatasto(p) {
    const im = p.imm || {}; if (!window.Mappa || !(im.particella || (im.coord && im.coord.length === 2))) return "";
    const c = ctrlCat[p.id]; if (!c || c.k !== chiaveCat(p)) { setTimeout(() => controlloCatasto(pratica(p.id)), 80); return `<small class="ass-nota">🔍 Controllo visura e mappa…</small>`; }
    if (!c.R || !c.R.length) return "";
    const IC = { no: "✔", si: "⛔", verifica: "🔎" };
    return `<div class="ass-luogo"><b>🔍 Visura e mappa</b>${c.R.map((r) => `<div class="geo-r es-${r.e}"><span class="geo-e">${IC[r.e]}</span><span><small>${esc(r.t)}</small></span></div>`).join("")}</div>`;
  }
  // 🏢 idee 13 e 25: ogni giorno (app aperta) lo studio ricontrolla i luoghi delle pratiche aperte con la scheda più vecchia di 30 giorni;
  // se cambia un vincolo, un rischio o una fascia di rispetto, lo scrive nella pratica e manda l'avviso (senza nome del cliente)
  async function giroLuoghi() {
    if (!window.Geo || get("ass_giro_luoghi", "") === new Date().toISOString().slice(0, 10)) return;
    put("ass_giro_luoghi", new Date().toISOString().slice(0, 10));
    const L = PR.filter((p) => p.stato === "aperta" && p.luogo && luogoGiusto(p) && Date.now() - Math.max(p.luogo.d || 0, p.luogo.prova || 0) > 30 * 864e5).sort((a, b) => Math.max(a.luogo.d || 0, a.luogo.prova || 0) - Math.max(b.luogo.d || 0, b.luogo.prova || 0)).slice(0, 3);
    for (const p of L) { p.luogo.prova = Date.now(); salvaLista(); // segno il tentativo: se i portali non rispondono, domani tocca alle altre
      const prima = {}; (p.luogo.righe || []).filter((r) => ["vincoli", "rischi", "fasce"].includes(r.g) && r.esito !== "errore").forEach((r) => { prima[r.k] = r.esito; });
      const S = await aggiornaLuogo(p, true); const q = pratica(p.id); if (!S || !q || q.luogo !== S) continue;
      const cambi = (S.righe || []).filter((r) => prima[r.k] && r.esito !== "errore" && prima[r.k] !== r.esito);
      if (!cambi.length) continue;
      const t = cambi.map((r) => `${r.k}: da «${Geo.ESITO[prima[r.k]] || prima[r.k]}» a «${Geo.ESITO[r.esito] || r.esito}» (${r.fonte})`).join("; ");
      (q.fatti = q.fatti || []).push({ t: `📍 Cambiato il luogo: ${t}`.slice(0, 300), fig: "", d: Date.now() }); salvaLista();
      if (get("ass_avvisi", "si") === "si") notifica("avviso", titoloAnon(q), ["📍 Ricontrollando le mappe del luogo è cambiato qualcosa:", ...cambi.slice(0, 4).map((r) => `• ${r.k}: ora ${Geo.ESITO[r.esito] || r.esito}`), "👉 Apri la pratica: tab Dati, «Il luogo»."], { pid: q.id, fonte: "Motore delle mappe" });
    }
  }
  setTimeout(() => { quandoLibero(() => giroLuoghi().catch((e) => problema("Ricontrollo dei luoghi", e))); }, 200000);
  function quadroDocx(p) {
    const S = p && p.luogo; if (!S || !window.Geo) return;
    const B = [...intestaDocx(p, "Quadro dei vincoli, dei rischi e delle fasce di rispetto")];
    window.Geo.GRUPPI.forEach(([g, t]) => { const L = (S.righe || []).filter((r) => r.g === g); if (L.length) B.push({ h: t.replace(/^\S+\s+/, "") }, { tab: [["Voce", "Esito", "Dettaglio", "Fonte"], ...L.map((r) => [r.k, window.Geo.ESITO[r.esito] || r.esito, r.v, r.fonte || ""])] }); });
    B.push({ p: `Dati raccolti automaticamente il ${new Date(S.d).toLocaleDateString("it-IT")} dai portali pubblici indicati in ogni riga. Sono indicativi: fanno fede il certificato di destinazione urbanistica (CDU), gli atti del Comune e degli enti competenti. Le voci «da verificare» vanno controllate prima di firmare.`, i: true, size: 9 });
    Promise.resolve(consegnaDocx(p.id, "Quadro dei vincoli " + (p.titolo || ""), B)).catch(() => { A.errore = "Non sono riuscito a creare il quadro dei vincoli: riprova."; aggiorna(); });
  }
  window.apriMappaPratica = (pid) => { const p = pratica(pid); if (p) apriMappa(p); }; // v283: dalla Home, «Mappa» accanto alla pratica
  window.praticaHaPunto = (pid) => { const p = pratica(pid); return !!p && haPunto(p); };
  function apriMappa(p) {
    if (!window.Mappa) return;
    if (!p) return window.Mappa.apri({ gps: true,
      pratiche: PR.filter((x) => x.imm && ((x.imm.coord && x.imm.coord.length === 2) || (x.imm.comune && x.imm.foglio && x.imm.particella))).map((x) => ({ id: x.id, titolo: x.titolo, comune: x.imm.comune, foglio: x.imm.foglio, particella: x.imm.particella, sez: x.imm.sezione || "", ...(x.imm.coord ? { la: x.imm.coord[0], lo: x.imm.coord[1] } : {}) })),
      apriPratica: (id) => { const pa = pratica(id); if (!pa) return; A.acc = false; A.imparare = false; A.bacheca = false; A.agenda = false; A.tutte = false; A.nuova = false; A.ptab = "dati"; A.aperta = id; A.fig = pa.fig || A.fig; A.errore = ""; aggiorna(); window.scrollTo(0, 0); },
      cantiere: (id, o) => { const pa = pratica(id); if (!pa) return; A.acc = false; A.imparare = false; A.bacheca = false; A.agenda = false; A.tutte = false; A.nuova = false; A.aperta = id; A.fig = pa.fig || A.fig; A.ptab = o && o.tempo ? "attrezzi" : "dati";
        if (o && o.tempo && !(pa.tempo || {}).on) { avviaFerma(pa); salvaLista(); } A.errore = ""; aggiorna(); window.scrollTo(0, 0); },
      nuova: (d) => { A.acc = false; A.imparare = false; A.bacheca = false; A.agenda = false; A.tutte = false; A.aperta = null; A.nuova = true; A.nuovoTit = `Immobile ${d.comune} Fg ${d.foglio} Part ${d.particella}`; A.tmpImm = { comune: d.comune, foglio: d.foglio, particella: d.particella, sub: d.sub || "" }; aggiorna(); window.scrollTo(0, 0); } });
    const im = p.imm || {};
    if (!im.comune && !im.foglio && !im.indirizzo && !(A.mapProv = A.mapProv || {})[p.id]) { A.mapProv[p.id] = true; const tx = [p.titolo, ...msgsDi(p.id).filter((m) => m.r === "u").map((m) => m.t)].join(". "), ind = window.Mappa.indirizzoNelTesto && window.Mappa.indirizzoNelTesto(tx); if (ind) { window.Mappa.localizza(tx).then((r) => { if (r && (r.comune || r.la)) { Object.assign(p.imm = p.imm || {}, r.comune ? { comune: r.comune } : {}, r.indirizzo ? { indirizzo: r.indirizzo } : {}, r.foglio ? { foglio: r.foglio, particella: r.particella, sezione: r.sez || "", daVerificare: true } : {}); salvaLista(); } apriMappa(p); }).catch(() => {}); return; } }
    window.Mappa.apri({ imm: im, comune: im.comune,
      usa: (d) => { p.imm = Object.assign({}, p.imm || {}, { comune: d.comune, foglio: d.foglio, particella: d.particella }, d.sub ? { sub: d.sub } : {}, { supGrafica: d.superficie, coord: [+d.la.toFixed(6), +d.lo.toFixed(6)], daVerificare: false, sezione: d.sezione || "" }, d.omi ? { omi: { zona: d.omi.zona, nome: d.omi.nome, sem: d.omi.sem, q: (d.omi.q || []).slice(0, 6) } } : {});
        p.fatti = p.fatti || []; const t = `Immobile: ${d.comune}, foglio ${d.foglio}, particella ${d.particella}${d.sub ? ", sub " + d.sub : ""}; superficie grafica ≈ ${d.superficie} m² (dalla mappa)${d.omi ? `; zona OMI ${d.omi.zona}${(d.omi.q || [])[0] ? ` (${d.omi.q[0].tip} ${d.omi.q[0].stato.toLowerCase()} ${d.omi.q[0].vmin}–${d.omi.q[0].vmax} €/m², semestre ${d.omi.sem})` : ""}` : ""}`;
        if (!p.fatti.some((f) => f.t === t)) p.fatti.push({ t: t.slice(0, 300), fig: "", d: Date.now() }); salvaLista(); aggiorna(); aggiornaLuogo(p, true); },
      luogo: (S, pt) => { const q = pratica(p.id); if (!q) return; const im2 = q.imm = q.imm || {}; if (!im2.coord && pt) { im2.coord = [+pt.la.toFixed(6), +pt.lo.toFixed(6)]; im2.coordDa = "mappa"; }
        q.luogo = Object.assign({}, S, { chiave: pt ? `${(+pt.la).toFixed(5)},${(+pt.lo).toFixed(5)}` : "" }); salvaLista(); aggiorna(); if (!luogoGiusto(q)) aggiornaLuogo(q, true); },
      punto: (d) => { const im2 = p.imm = p.imm || {}; im2.coord = [d.la, d.lo]; im2.coordDa = d.da; if (!im2.comune && d.comune) im2.comune = d.comune; if (!im2.foglio && d.foglio && d.particella) Object.assign(im2, { foglio: d.foglio, particella: d.particella, daVerificare: true });
        p.fatti = p.fatti || []; p.fatti.push({ t: `Posizione ${d.da === "gps" ? "GPS del telefono (sul posto" + (d.acc ? ", precisione ±" + d.acc + " m" : "") + ")" : "scelta sulla mappa"}: ${d.la}, ${d.lo} – https://www.google.com/maps?q=${d.la},${d.lo}`.slice(0, 300), fig: "", d: Date.now() }); salvaLista(); aggiorna(); aggiornaLuogo(p, true); },
      foto: (() => { try { const D = A.docs[p.id] || [], S = sopr(p).foto, ids = new Set(S.map((f) => f.id)); return [...S.filter((f) => f.gps).map((f, i) => { const d = D.find((x) => x.id === f.id); return { la: f.gps.lat, lo: f.gps.lon, n: i + 1, nota: f.nota || "", ts: f.ts, url: d ? urlDoc(d) : "" }; }),
        ...D.filter((d) => d.gps && !ids.has(d.id)).map((d) => ({ la: d.gps.lat, lo: d.gps.lon, n: "da Telegram", nota: d.descr || d.nome || "", ts: d.creato, url: urlDoc(d) }))]; } catch (e) { return []; } })(),
      faldone: async ({ blob, w, h }, nome) => { await addDoc({ id: nuovoId(), pid: p.id, nome, mime: "image/png", size: blob.size, blob, w, h, creato: Date.now(), escluso: true, priv: true, cat: "Catasto" }); caricaDocs(p.id); },
      appunti: (p.appunti || []).slice(-60),
      appunto: (a) => { const q = pratica(p.id); if (!q) return; (q.appunti = q.appunti || []).push(a); q.appunti = q.appunti.slice(-100); (q.fatti = q.fatti || []).push({ t: `Appunto sul posto: ${a.t}`.slice(0, 300), fig: "", d: Date.now() }); salvaLista(); },
      rilievoGps: (r) => { const q = pratica(p.id); if (!q) return; const im2 = q.imm = q.imm || {}; im2.rilievoGps = r; if (!im2.coord) { const c = r.pts.reduce((a, x) => [a[0] + x[0] / r.pts.length, a[1] + x[1] / r.pts.length], [0, 0]); im2.coord = [+c[0].toFixed(6), +c[1].toFixed(6)]; im2.coordDa = "gps"; }
        (q.fatti = q.fatti || []).push({ t: `Rilievo camminando col GPS: superficie ≈ ${r.area} m², perimetro ≈ ${r.per} m (${r.pts.length} punti, precisione ±${r.acc} m, indicativo)`, fig: "", d: Date.now() }); salvaLista(); aggiorna(); },
      // 🕰️ prova dell'epoca: la tavola va nel Faldone; i tecnici la guardano solo quando Francesco lo chiede, in una copia senza Comune, foglio e particella
      epoca: async ({ blob, w, h }, nome) => { await addDoc({ id: nuovoId(), pid: p.id, nome, mime: "image/png", size: blob.size, blob, w, h, creato: Date.now(), escluso: true, priv: true, cat: "Catasto" }); caricaDocs(p.id); },
      chiediEpoca: async ({ blobIA }, anni) => { const q = pratica(p.id); if (!q) return; A.aperta = q.id; A.ptab = "chat"; aggiorna();
        invia(`🕰️ Guarda la tavola «Prova dell'epoca» (foto aeree: ${anni.join(", ")}; la particella è contornata in arancione). Dimmi da quale foto si vede l'opera o il fabbricato e cosa cambia da un anno all'altro, e cosa significa per la regolarità: opera prima del 1967, condoni 1985/1994/2003, sanatoria, prova dell'epoca di costruzione. Se una foto non basta a dirlo, scrivilo.`, { pid: q.id, daApp: true, immagine: { mime: "image/png", data: await b64(blobIA) } }); } });
  }
  // 🗂️ UFFICIO AUTONOMO: dopo ogni scambio il capo ufficio decide quali documenti preparare adesso e chi li fa;
  // ogni professionista prepara la sua BOZZA da solo (in coda, uno dopo l'altro) e dice cosa gli manca. L'utente rivede.
  const tUff = {};
  function programmaUfficio(pid) { clearTimeout(tUff[pid]); tUff[pid] = setTimeout(() => ufficio(pid).catch(() => {}), 6000); }
  async function ufficio(pid) {
    const p = pratica(pid); if (!p || p.stato !== "aperta" || !haIA() || get("ass_ufficio", "si") !== "si" || !puoFig(p.fig, "ufficio") || get("ass_riservato", false)) return; // 🔒 v229 riservata: niente bozze online
    const oggi = new Date().toISOString().slice(0, 10); p.ufficio = p.ufficio || { fatti: [] }; if ((p.ufficio.giorni || {})[oggi] >= 4) return;
    const team = [p.fig, ...(p.team || [])], M = MOD(), fatti = new Set([...(p.ufficio.fatti || []), ...msgsDi(pid).filter((m) => m.doc).map((m) => m.mid || "")]);
    const elenco = Object.entries(M).filter(([k, m]) => (m.per || []).some((f) => team.includes(f)) && !fatti.has(k)).slice(0, 80);
    if (!elenco.length) return;
    const conv = msgsDi(pid).filter((m) => !m.nascosto).slice(-12).map((m) => `${m.r === "u" ? "CLIENTE/UTENTE" : nomeFig(m.fig)}: ${String(m.t).slice(0, 500)}`).join("\n");
    let r; try { r = await rispondi(`PRATICA: ${p.titolo}\nDATI: ${JSON.stringify(p.imm || {})}\nCONVERSAZIONE:\n${conv}\n\nMODELLI DISPONIBILI (chiave — nome — professionisti):\n${elenco.map(([k, m]) => `${k} — ${m.nome} — ${(m.per || []).filter((f) => team.includes(f)).join(",")}`).join("\n")}`, { senzaStoria: true, sistema: `Sei il capo ufficio di uno studio tecnico. In base alla conversazione decidi quali documenti conviene iniziare a preparare SUBITO come bozza, come farebbero dei dipendenti esperti senza aspettare ordini: solo quelli che servono davvero a questa pratica in questa fase e per cui ci sono già abbastanza informazioni. Rispondi SOLO con righe: id_professionista | chiave_modello | perché in poche parole. Massimo 2 righe. Se non c'è niente da preparare adesso scrivi NESSUNO.` }); } catch (e) { return; }
    const L = []; String(r.testo || "").split("\n").forEach((riga) => { const m = /^\s*[-*•]?\s*([a-z_]+)\s*\|\s*([a-z0-9_]+)\s*\|\s*(.*)$/i.exec(riga); if (m && team.includes(m[1].toLowerCase()) && M[m[2]] && !fatti.has(m[2]) && L.length < 2) L.push({ fig: m[1].toLowerCase(), k: m[2], perche: m[3].slice(0, 160) }); });
    if (!L.length) return;
    p.ufficio.fatti = [...(p.ufficio.fatti || []), ...L.map((x) => x.k)]; p.ufficio.giorni = { [oggi]: ((p.ufficio.giorni || {})[oggi] || 0) + L.length }; salvaLista();
    const Ms = msgsDi(pid); Ms.push({ r: "a", fig: p.fig, t: `🗂️ Ci mettiamo al lavoro: ${L.map((x) => `${nomeFig(x.fig)} prepara la bozza di «${M[x.k].nome}» (${x.perche})`).join("; ")}. Ve le lascio nel Faldone da rivedere.`, d: Date.now() }); put("ass_p_" + pid, Ms); aggiorna();
    for (const x of L) invia("", { pid, fig: x.fig, modulo: x.k, scalOk: true, nascondi: true, intervento: "bozza preparata di sua iniziativa", extra: "LAVORO AUTONOMO: stai preparando questa bozza di tua iniziativa dopo la riunione. Usa i dati della pratica e della conversazione; non inventare dati: lascia i segnaposto dove mancano e chiudi con «Mi manca:» e l'elenco puntato delle informazioni o dei documenti da chiedere al cliente." });
  }
  window._ufficio = ufficio;
  // 📍 via e comune detti in chat → punto sulla mappa → foglio e particella (da confermare), in automatico
  async function trovaSullaMappa(p, testo) {
    if (!p || !window.Mappa || !Mappa.localizza || get("ass_riservato", false)) return; // 🔒 v229 riservata: l'indirizzo scritto non va ai servizi online
    const im = (p.imm = p.imm || {}); if (im.foglio && im.particella && !im.daVerificare) return;
    if (!Mappa.indirizzoNelTesto(testo)) return;
    let r; try { r = await Mappa.localizza(testo, im.comune); } catch (e) { return; } if (!r || (!r.la && !r.comune)) return;
    const prima = JSON.stringify([im.comune, im.foglio, im.particella]);
    if (r.comune) im.comune = r.comune; if (r.indirizzo) im.indirizzo = r.indirizzo; if (r.la) im.coord = [+r.la.toFixed(6), +r.lo.toFixed(6)];
    if (r.foglio) { im.foglio = r.foglio; im.particella = r.particella; im.sezione = r.sez || ""; im.daVerificare = true; }
    salvaLista(); if (JSON.stringify([im.comune, im.foglio, im.particella]) === prima) return;
    const C = r.candidati || [], t = r.foglio
      ? `📍 Ho cercato sulla mappa catastale «${r.indirizzo}${r.comune ? ", " + r.comune : ""}»: ${r.sicuro ? "il civico cade in" : "la particella più vicina al punto trovato è in"} ${r.sez ? "sezione " + r.sez + ", " : ""}foglio ${r.foglio}, particella ${r.particella}${C.length > 1 ? ` (altre vicine: ${C.slice(1).map((x) => `foglio ${x.foglio} part. ${x.particella}, ${x.d} m`).join("; ")})` : ""}. L'ho messo nei Dati della pratica come DA CONFERMARE: tocca 🗺️ per vederla e, se è quella giusta, «Usa nella pratica».`
      : r.noIdx ? `📍 Ho trovato «${r.indirizzo}» a ${r.comune} sulla mappa, ma per questo Comune l'elenco delle particelle si sta ancora preparando: tocca 🗺️ e poi la particella per leggerne foglio e numero.`
      : `📍 Ho trovato ${r.indirizzo ? "«" + r.indirizzo + "» a " : ""}${r.comune}: tocca 🗺️ per vedere la zona e scegliere la particella.`;
    const M = msgsDi(p.id); M.push({ r: "a", fig: p.fig, t, d: Date.now() }); put("ass_p_" + p.id, M); if (A.aperta === p.id) aggiorna();
  }
  // dettatura e messaggi: «foglio 5 particella 1009 sub 3» finisce nei dati dell'immobile
  function catastaliDaTesto(p, testo) {
    if (!p || !window.Mappa || !/foglio|particell|mappale|\bsub\b|subaltern/i.test(testo || "")) return false;
    const r = window.Mappa.leggi(testo); if (r.foglio == null && !r.part && !r.sub) return false;
    const im = (p.imm = p.imm || {}); let n = 0;
    if (r.foglio != null && !im.foglio) { im.foglio = String(r.foglio); n++; } if (r.part && !im.particella) { im.particella = r.part; n++; } if (r.sub && !im.sub) { im.sub = r.sub; n++; }
    if (n) salvaLista(); return n > 0;
  }

  // ---------- 📚 STUDIO QUOTIDIANO: ogni giorno gli assistenti leggono le novità e ne tengono le regole nuove (1 domanda al giorno) ----------
  const studioDi = (fid) => get("ass_studio", []).filter((x) => x.fig === fid && Date.now() - x.d < 45 * 864e5).slice(-25); // v226: 25 (lo studio del settore porta tutte le novità)
  async function studioQuotidiano(forza) {
    const oggi = new Date().toISOString().slice(0, 10), st = get("ass_studio_stato", {});
    if ((!forza && st.giorno === oggi) || A.studiando || !haIA() || !(state.news || []).length) return;
    const dopo = forza ? 0 : st.ultimaNews || Date.now() - 3 * 864e5;
    const N = (state.news || []).filter((n) => (n.nicchia === "edilizia" || !n.nicchia) && (n.normativa || n.tipo === "ufficiale" || n.tipo === "software") && Date.parse(n.pubblicata || n.visto) > dopo)
      .sort((a, b) => Date.parse(b.pubblicata || b.visto) - Date.parse(a.pubblicata || a.visto)).slice(0, 30);
    put("ass_studio_stato", { giorno: oggi, ultimaNews: Date.now(), n: N.length, ok: st.ok });
    if (!N.length) return;
    A.studiando = true;
    try {
      const an = state.anteprime || {}, testo = N.map((n, i) => `[N${i + 1}] ${String(n.pubblicata || n.visto || "").slice(0, 10)} · ${n.fonte_nome || ""}${n.tipo === "ufficiale" ? " (ufficiale)" : ""} · ${n.titolo}${(an[n.id] || {}).desc || n.sintesi ? " — " + ((an[n.id] || {}).desc || n.sintesi).slice(0, 300) : ""}`).join("\n");
      const elenco = FIGURE.map((f) => `${f.id}: ${f.nome}`).join("; ");
      const r = await rispondi(testo, { sistema: `Sei il responsabile della formazione di uno studio tecnico multidisciplinare italiano. Leggi le NOVITÀ di oggi e, per ciascun professionista interessato, estrai al massimo 3 cose NUOVE e CONCRETE da sapere da domani (una norma cambiata o abrogata, un nuovo obbligo o scadenza, un bando o contributo, una semplificazione, una nuova versione di un software o portale con cosa cambia). Professionisti: ${elenco}. Prima VERIFICA con la ricerca web il testo ufficiale (Gazzetta Ufficiale, Normattiva, enti, ordini professionali, siti dei software): scarta ciò che non trovi confermato. Scrivi SOLO righe nel formato: id | cosa sapere in una frase precisa con numeri, articolo e norma | Nx. Niente righe per notizie generiche o pubblicitarie.
Poi la RIUNIONE DEL CAFFÈ di domattina: ogni professionista passa ai colleghi di altre materie le novità che servono anche a loro (es. il geometra avvisa l'ingegnere di una modifica al Testo unico edilizia). Righe nel formato: CAFFE | id_chi_parla | id_chi_ascolta | cosa gli dice in una frase | Nx (massimo 8 righe). Se non c'è niente di utile, scrivi NESSUNA.`, senzaStoria: true, web: true });
      const L = get("ass_studio", []), ids = new Set(FIGURE.map((f) => f.id)); let n = 0;
      String(r.testo || "").split("\n").forEach((riga) => { const m = /^\s*[-*•]?\s*([a-z_]+)\s*\|\s*(.+?)\s*\|\s*\[?N(\d+)\]?\s*$/i.exec(riga); if (!m || !ids.has(m[1].toLowerCase())) return; const nn = N[+m[3] - 1]; const t = m[2].replace(/\*\*/g, "").slice(0, 260);
        if (L.some((x) => x.fig === m[1].toLowerCase() && x.t === t)) return; L.push({ fig: m[1].toLowerCase(), t, fonte: nn ? `${nn.fonte_nome || ""}, ${String(nn.pubblicata || nn.visto || "").slice(0, 10)}` : "", link: nn ? nn.link : "", nid: nn ? nn.id : "", d: Date.now(), g: new Date().toLocaleDateString("it-IT", { day: "2-digit", month: "2-digit" }) }); n++; });
      const C = [];
      String(r.testo || "").split("\n").forEach((riga) => { const m = /^\s*[-*•]?\s*CAFF[EÈ]\s*\|\s*([a-z_]+)\s*\|\s*([a-z_]+)\s*\|\s*(.+?)\s*\|\s*\[?N(\d+)\]?\s*$/i.exec(riga); if (!m || !ids.has(m[1].toLowerCase()) || !ids.has(m[2].toLowerCase())) return; const nn = N[+m[4] - 1], da = m[1].toLowerCase(), a = m[2].toLowerCase(), t = m[3].replace(/\*\*/g, "").slice(0, 260);
        C.push({ da, a, t, link: nn ? nn.link : "" }); L.push({ fig: a, t: `Da ${nomeFig(da)}: ${t}`, fonte: nn ? `${nn.fonte_nome || ""}, ${String(nn.pubblicata || nn.visto || "").slice(0, 10)}` : "", link: nn ? nn.link : "", nid: nn ? nn.id : "", d: Date.now(), g: new Date().toLocaleDateString("it-IT", { day: "2-digit", month: "2-digit" }) }); });
      put("ass_caffe", { giorno: oggi, righe: C.slice(0, 8), fonti: (r.web || []).slice(0, 5).map((w) => ({ t: w.title, u: w.uri })) });
      put("ass_studio", tagliaStudio(L)); put("ass_studio_stato", { giorno: oggi, ultimaNews: Date.now(), n: N.length, ok: n, quando: Date.now() });
      if (n && !A.aperta) aggiorna();
    } catch (e) { put("ass_studio_stato", { giorno: "", ultimaNews: dopo }); problema("Studio quotidiano e riunione del caffè", e); } finally { A.studiando = false; }
  }
  // ---------- 📚 v226 STUDIO DEL SETTORE (scelta di Francesco, 9/12): ogni tecnico, ogni giorno, studia TUTTE le novità del suo settore
  // sui SUOI portali e fonti (FONTI), con la ricerca web (verifica mai tolta). Con l'ufficio H24 acceso lo fa Cloudflare (2 tecnici all'ora,
  // tutti in un giorno); se no il telefono, 3 tecnici a ogni apertura. Le novità entrano nello studio del tecnico (ass_studio, 45 giorni)
  // e i nuovi strumenti tra le competenze da imparare (ass_imparare). Stato in ass_studio_set { fid: quando }.
  const STUDIO_OGNI = 20 * 36e5;
  // tetto PER TECNICO (non uno per tutti): 40 righe dello studio del settore e 15 dalle notizie, così nessuno spinge fuori gli altri
  function tagliaStudio(L) { const c = {}; return L.slice().reverse().filter((x) => { const k = x.fig + (x.set ? "|s" : "|n"); c[k] = (c[k] || 0) + 1; return c[k] <= (x.set ? 40 : 15); }).reverse(); }
  // «Da imparare»: le voci dello studio non ancora fatte restano al massimo 40; le altre (chat, fatte) non si toccano
  function tagliaImparare(I) { const st = I.filter((x) => x.da === "studio" && !x.fatto); if (st.length <= 40) return I; const via = new Set(st.slice(0, st.length - 40).map((x) => x.id)); return I.filter((x) => !via.has(x.id)); }
  function preparaStudio(f) {
    const F = FONTI[f.id] || [], ora = new Date(), mese = ora.toLocaleDateString("it-IT", { month: "long", year: "numeric" });
    const gia = studioDi(f.id).slice(-12).map((x) => "- " + String(x.t).slice(0, 160)).join("\n");
    const sistema = `Sei ${f.nome} in uno studio multidisciplinare in provincia di Caserta. Il tuo mestiere: ${String(f.ruolo || "").slice(0, 700)}
Oggi è il ${ora.toLocaleDateString("it-IT")}. È la tua ora di STUDIO quotidiano: come un vero consulente devi sapere SEMPRE tutto quello che è cambiato nel tuo settore, non una cosa sola. Le tue fonti di fiducia: ${F.map((x) => x[0] + " (" + x[1] + ")").join(", ") || "siti ufficiali del tuo settore"}.
Leggi i RISULTATI DELLA RICERCA WEB e scrivi TUTTE le novità concrete degli ultimi 30 giorni che un professionista del tuo settore deve sapere da domani: norme nuove o cambiate, scadenze, importi e aliquote, tassi e rendimenti, bandi e contributi, prodotti e offerte nuove con il loro nome preciso, sentenze e chiarimenti ufficiali, nuove versioni di portali e software. Solo cose confermate da una fonte dei risultati e ancora in vigore oggi: preferisci le fonti ufficiali e le tue fonti di fiducia. Niente notizie generiche o pubblicità.${gia ? `\nGIÀ LO SAI (non ripeterle, salvo che siano cambiate):\n${gia}` : ""}
Scrivi SOLO righe in questo formato:
SAPERE | cosa sapere in una frase precisa con numeri, date, norma o nome del prodotto | Wn
STRUMENTO | nome del nuovo software, portale, app o servizio | a cosa serve, massimo 15 parole | Wn
Wn è il numero del risultato web che lo conferma. Massimo 12 righe SAPERE e 3 STRUMENTO. Se non c'è niente di nuovo e confermato scrivi solo NESSUNA.`;
    const parole = (PAROLE[f.id] || []).filter((w) => w.length > 4).slice(0, 3).map((w) => w.trim()).join(" ");
    return { sistema, domanda: `Studia adesso tutte le novità del tuo settore (${f.nome}) uscite nell'ultimo mese.`, q: [`novità ${f.nome.toLowerCase()} ${mese}`, `${parole || f.nome} novità ${mese} ${F.slice(0, 3).map((x) => x[0]).join(" ")}`] };
  }
  // legge le righe SAPERE / STRUMENTO; web = [{title, uri}] nell'ordine dei [Wn]
  function applicaStudio(fid, testo, web, meta = {}) {
    if (!FIGURE.some((f) => f.id === fid)) return 0;
    const L = get("ass_studio", []), I = get("ass_imparare", []), g = new Date().toLocaleDateString("it-IT", { day: "2-digit", month: "2-digit" }); let n = 0, ni = 0;
    const fonte = (k) => { const w = (web || [])[+k - 1] || null; return w ? { f: String(w.title || "").slice(0, 80), u: w.uri || w.url || "" } : null; };
    String(testo || "").split("\n").forEach((riga) => {
      const s = /^\s*[-*•]?\s*\**SAPERE\**\s*\|\s*(.+?)\s*\|\s*\[?W(\d+)\]?\s*$/i.exec(riga);
      if (s) { const t = s[1].replace(/\*\*/g, "").slice(0, 300), w = fonte(s[2]); if (!w || L.some((x) => x.fig === fid && x.t === t)) return;
        L.push({ fig: fid, t, fonte: w.f, link: w.u, d: meta.d || Date.now(), g, set: true, h24: !!meta.h24 }); n++; return; }
      const m = /^\s*[-*•]?\s*\**STRUMENTO\**\s*\|\s*([^|]+?)\s*\|\s*(.+?)\s*\|\s*\[?W(\d+)\]?\s*$/i.exec(riga);
      if (m) { const w = fonte(m[3]), x = { id: nuovoId(), fig: fid, t: m[1].replace(/\*\*/g, "").trim().slice(0, 140), m: m[2].replace(/\*\*/g, "").trim().slice(0, 160), da: "studio", link: w ? w.u : "" };
        if (w && !I.some((y) => y.t === x.t) && !giaImparata(x)) { I.push(x); ni++; } }
    });
    if (n) put("ass_studio", tagliaStudio(L)); if (ni) put("ass_imparare", tagliaImparare(I));
    const S = get("ass_studio_set", {}); S[fid] = meta.d || Date.now(); put("ass_studio_set", S);
    return n + ni;
  }
  async function studioSettore(f, manuale) {
    if (!f || !haIA() || (A.studioSet = A.studioSet || {})[f.id]) return null;
    if (A.attesa && !manuale) return null;
    A.studioSet[f.id] = true; if (manuale) aggiorna();
    try {
      const x = preparaStudio(f);
      const r = await rispondi(x.domanda, { sistema: x.sistema, senzaStoria: true, senzaAnagrafica: true, web: true, queryWeb: x.q[0], leggero: !manuale });
      if (!(r.web || []).length) throw new Error("nessuna fonte web trovata: lo studio non si salva senza verifica");
      return applicaStudio(f.id, r.testo, r.web);
    } catch (e) { problema(`Studio del settore (${f.nome})`, e); return null; } finally { delete A.studioSet[f.id]; if (manuale) aggiorna(); }
  }
  // senza ufficio H24: a ogni apertura studiano i 3 tecnici che non studiano da più tempo
  async function studioSettoriGiro() {
    if (h24Attivo() || !haIA() || get("ass_avvisi", "si") !== "si") return;
    const S = get("ass_studio_set", {}), ora = Date.now();
    for (const f of FIGURE.filter((x) => ora - (S[x.id] || 0) > STUDIO_OGNI).sort((a, b) => (S[a.id] || 0) - (S[b.id] || 0)).slice(0, 3)) {
      if (A.attesa) return; await studioSettore(f, false);
    }
  }
  function pannelloStudio() {
    const L = get("ass_studio", []).slice(-30).reverse(), st = get("ass_studio_stato", {});
    return `<div class="ass-area"><div class="ass-area-t"><span>📚 Studio quotidiano</span><small>${st.quando ? "ultimo: " + new Date(st.quando).toLocaleString("it-IT", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "non ancora fatto"}</small></div>
      <p class="ass-nota">Ogni giorno ogni tecnico studia TUTTE le novità del suo settore sui suoi portali (con l'ufficio H24 acceso lo fa Cloudflare, anche ad app chiusa), con la ricerca web, e tiene a mente le cose nuove per 45 giorni. In più, alla prima apertura, tutti leggono le novità normative della rassegna. Le fonti di ognuno sono nella sua stanza.</p>
      ${L.length ? L.map((x) => { const f = FIGURE.find((y) => y.id === x.fig) || {}; return `<div class="ass-comp"><span><b>${f.ic || "📚"} ${esc(x.t)}</b><small>${esc(f.nome || "")} · ${esc(x.g || "")}${x.fonte ? " · " + esc(x.fonte) : ""}${x.link ? ` · <a href="${esc(x.link)}" target="_blank" rel="noopener">fonte</a>` : ""}</small></span></div>`; }).join("") : `<p class="ass-nota">Ancora niente: comparirà dopo il primo studio.</p>`}
      <details class="ass-nota"><summary>Facoltativo: studia ora</summary><button class="mini ass-si" data-ass-studiaora${A.studiando || A.studiaTutto ? " disabled" : ""}>${A.studiando || A.studiaTutto ? "⏳ Sto studiando…" : "📚 Studia adesso le novità"}</button></details></div>`;
  }
  // ---------- 🧑‍💼 IL CAPO DEI TECNICI (v201, idea di Francesco): come il coordinatore di un progetto, sta sopra ai tecnici.
  // Ogni giorno: 1) pagella di ognuno (studio recente, pratiche in carico, proposte serali, lezioni utili, errori);
  // 2) chi non studia da più di 3 giorni viene mandato a studiare; 3) un'IA rilegge le pratiche aperte (ANONIME) e
  // smista il lavoro: chi altro serve in squadra, quali pratiche hanno la precedenza (anche per l'ufficio H24).
  function pagellaTecnici() {
    const ora = Date.now(), S = get("ass_studio", []), Ap = get("ass_apprese", []), Lz = get("ass_lezioni", []), Pb = get("ass_problemi", []);
    const AP = PR.filter((p) => p.stato === "aperta" && !p.corso);
    return FIGURE.map((f) => {
      const st = [...S.filter((x) => x.fig === f.id), ...Ap.filter((x) => x.fig === f.id)];
      const ult = st.reduce((m, x) => Math.max(m, x.d || 0), 0), st14 = st.filter((x) => ora - x.d < 14 * 864e5).length;
      const guida = AP.filter((p) => p.fig === f.id), squadra = AP.filter((p) => p.fig !== f.id && (p.team || []).includes(f.id));
      const sera = PR.filter((p) => p.sera && p.sera.fig === f.id && ora - p.sera.d < 30 * 864e5), seraBuone = sera.filter((p) => !p.sera.nulla);
      const lez = Lz.filter((x) => x.fig === f.id), lezFid = lez.length ? lez.reduce((s, x) => s + fidDi(x), 0) / lez.length : 0.5;
      const err = Pb.filter((x) => ora - (x.d || 0) < 14 * 864e5 && String(x.dove || "").includes(f.nome)).length;
      const ferme = guida.filter((p) => ora - (p.agg || 0) > 10 * 864e5).length;
      const giorni = ult ? Math.floor((ora - ult) / 864e5) : null;
      // voto 0-100: studio (35), proposte utili (25), fiducia nelle lezioni (20), pratiche non ferme (20), meno gli errori
      const voto = Math.max(0, Math.min(100, Math.round((giorni == null ? 0 : giorni <= 1 ? 35 : giorni <= 3 ? 25 : giorni <= 7 ? 12 : 0) + Math.min(25, seraBuone.length * 8 + st14) + lezFid * 20 + (guida.length ? 20 * (1 - ferme / guida.length) : 15) - err * 5)));
      return { f, ult, giorni, st14, guida: guida.length, squadra: squadra.length, sera: sera.length, seraBuone: seraBuone.length, lez: lez.length, lezFid, err, ferme, voto, carico: guida.length * 2 + squadra.length };
    });
  }
  const capoStato = () => get("ass_capo", {});
  async function capoGiro(forza) {
    const oggi = ymd(new Date()), st = capoStato();
    if ((!forza && st.giorno === oggi) || A.capoIn || !haIA()) return;
    A.capoIn = true; aggiorna();
    try {
      const Pg = pagellaTecnici(), AP = PR.filter((p) => p.stato === "aperta" && !p.corso).slice(0, 25);
      // 1) chi non studia da più di 3 giorni (e ha lavoro in corso) → studio subito
      const pigri = Pg.filter((x) => (x.guida || x.squadra) && (x.giorni == null || x.giorni > 3));
      if (pigri.length) await studioQuotidiano(true).catch((e) => problema("Il capo manda a studiare i tecnici", e));
      let righe = [], nota = "";
      if (AP.length) {
        const elenco = Pg.map((x) => `${x.f.id} (${x.f.nome}; voto ${x.voto}/100; guida ${x.guida}, in squadra ${x.squadra}): ${String(x.f.ruolo || "").slice(0, 160)}`).join("\n");
        const prat = AP.map((p, i) => { const c = (p.compiti || []).filter((k) => !k.ok && k.d).sort((a, b) => a.d.localeCompare(b.d))[0];
          return `P${i + 1} | ${titoloAnon(p)} | guida: ${p.fig} | squadra: ${(p.team || []).join(",") || "-"} | fase: ${faseDi(p)} | ferma da ${Math.floor((Date.now() - (p.agg || 0)) / 864e5)} giorni${c ? " | prossima scadenza " + c.d + ": " + maschera(c.t, p.id).slice(0, 80) : ""}`; }).join("\n");
        const r = await rispondi(`TECNICI DELLO STUDIO:\n${elenco}\n\nPRATICHE APERTE (anonime):\n${prat}`, { leggero: true, senzaStoria: true,
          sistema: `Sei il CAPO dei tecnici di uno studio tecnico multidisciplinare (titolare: ${titolare() || "il titolare"}). Come un coordinatore, distribuisci il lavoro per ruoli e competenze e decidi le precedenze. Per ogni pratica: priorità 1 (urgente: scadenza vicina o rischio sanzioni/soldi persi), 2 (normale), 3 (può aspettare); quali tecnici AGGIUNGERE alla squadra solo se servono davvero (massimo 2, solo id dall'elenco, mai chi c'è già); un perché in una frase. Tieni conto del carico: non dare tutto allo stesso tecnico. Rispondi SOLO con JSON: {"pratiche":[{"p":"P1","prio":1,"aggiungi":["id"],"perche":"..."}],"nota":"2-3 frasi per il titolare: chi lavora bene, chi va spronato, cosa fare oggi per primo"}` });
        const j = jsonOk(r.testo), ids = new Set(FIGURE.map((f) => f.id));
        for (const x of j.pratiche || []) {
          const p = AP[+(String(x.p || "").replace(/\D/g, "")) - 1]; if (!p) continue;
          const nuovi = (x.aggiungi || []).filter((id) => ids.has(id) && id !== p.fig && !(p.team || []).includes(id)).slice(0, 2);
          if (nuovi.length) p.team = [...new Set([...(p.team || []), ...nuovi])];
          p.prio = [1, 2, 3].includes(+x.prio) ? +x.prio : 2;
          p.capo = { d: Date.now(), perche: String(x.perche || "").slice(0, 240), nuovi };
          righe.push({ pid: p.id, prio: p.prio, nuovi, perche: p.capo.perche });
        }
        nota = String(j.nota || "").replace(/\*\*/g, "").slice(0, 600);
        salvaLista();
      }
      put("ass_capo", { giorno: oggi, d: Date.now(), nota, righe, pigri: pigri.map((x) => x.f.id), pagella: Pg.map((x) => ({ id: x.f.id, voto: x.voto, giorni: x.giorni })) });
      await preparaSolleciti().catch((e) => problema("Solleciti pronti", e));
      if (h24On()) h24Sync().catch(() => {});
    } catch (e) { problema("Il capo dei tecnici", e); } finally { A.capoIn = false; aggiorna(); }
  }
  setTimeout(() => capoGiro(false).catch(() => {}), 25000);
  setTimeout(() => { try { esameSeScaduto(); } catch (e) {} }, 90000); // v271: esame delle IA una volta a settimana, quando l'app è libera
  window.EsamiIA = { punteggioPer, settoreDi, ESAME_M: ESAME_M.map((x) => x[0]), dovuto: esameDovuto, avvia: esameSeScaduto, registra: registraEsame, storia: storiaEsami, punteggio, andamento };
  window.capoGiro = capoGiro; window.pagellaTecnici = pagellaTecnici;
  // ---------- 📨 SOLLECITI PRONTI (v203): quando aspettiamo il cliente da 5 giorni il tecnico scrive il messaggio (con i segnaposto,
  // niente dati veri all'IA); l'app ci mette nome e dati e tu premi solo WhatsApp o email. Uno nuovo al massimo ogni 7 giorni.
  async function preparaSolleciti() {
    const L = PR.filter((p) => p.stato === "aperta" && !p.corso && faseDi(p) === "cliente" && Date.now() - (p.faseD || p.agg || 0) > 5 * 864e5 && !(p.sollecito && Date.now() - p.sollecito.d < 7 * 864e5)).slice(0, 4);
    for (const p of L) {
      const man = checklistDoc(p).filter((c) => c.st === "manca").map((c) => "- " + c.t).slice(0, 8), giorni = Math.floor((Date.now() - (p.faseD || p.agg)) / 864e5);
      const r = await rispondi(`Pratica: ${titoloAnon(p)}. Aspettiamo il cliente da ${giorni} giorni.${man.length ? "\nDocumenti che mancano:\n" + man.join("\n") : ""}${(p.compiti || []).some((c) => !c.ok && c.d) ? "\nProssima scadenza: " + (p.compiti.filter((c) => !c.ok && c.d).sort((a, b) => a.d.localeCompare(b.d))[0].d) : ""}`, { leggero: true, senzaStoria: true,
        sistema: `Scrivi un SOLLECITO breve e cortese (massimo 6 righe) che il tecnico manda al cliente su WhatsApp o email, dandogli del lei. Comincia con «Gentile {{CLIENTE.NOME}},». Ricorda cosa ci serve per andare avanti (elenco puntato se ci sono documenti) e perché conviene non aspettare (scadenze, tempi dell'ente). Chiudi con «Cordiali saluti» e {{TECNICO.NOME}}. Usa SOLO i segnaposto, mai nomi inventati. Niente altro testo.` });
      const t = String(r.testo || "").replace(/^```\w*|```$/g, "").trim(); if (!t) continue;
      p.sollecito = { t, d: Date.now(), giorni }; salvaLista();
    }
  }
  function bloccoSolleciti() {
    const L = PR.filter((p) => p.stato === "aperta" && p.sollecito && !p.sollecito.inviato && faseDi(p) === "cliente");
    if (!L.length) return "";
    return `<div class="ass-pu-b"><b>📨 Solleciti pronti <small>${L.length}</small></b>${L.slice(0, 3).map((p) => { const cl = cliente(p.cliente) || {}, t = compila(p.sollecito.t, p.id), tel = String(cl.tel || "").replace(/[^\d+]/g, "").replace(/^(?!\+|00)(3\d{8,9})$/, "39$1").replace(/^\+/, "");
      return `<div class="ass-comp"><span><b>${esc(cl.nome || "Cliente")} · ${esc(p.titolo)}</b><small>${esc(t.slice(0, 180))}…</small></span><span class="ass-vbtn">${tel ? `<a class="mini" href="https://wa.me/${esc(tel)}?text=${encodeURIComponent(t)}" target="_blank" rel="noopener" data-ass-sollinv="${p.id}">📲 WhatsApp</a>` : ""}${cl.email ? `<a class="mini" href="mailto:${esc(cl.email)}?subject=${encodeURIComponent("Pratica " + p.titolo)}&body=${encodeURIComponent(t)}" data-ass-sollinv="${p.id}">✉️ Email</a>` : ""}<button class="mini" data-ass-sollcopia="${p.id}">📋 Copia</button></span></div>`; }).join("")}</div>`;
  }
  document.addEventListener("click", (e) => {
    const iv = e.target.closest("[data-ass-sollinv]"); if (iv) { const p = pratica(iv.dataset.assSollinv); if (p && p.sollecito) { p.sollecito.inviato = Date.now(); (p.fatti = p.fatti || []).push({ t: "Mandato un sollecito al cliente", fig: p.fig, d: Date.now() }); salvaLista(); setTimeout(aggiorna, 500); } return; }
    const cp = e.target.closest("[data-ass-sollcopia]"); if (cp) { const p = pratica(cp.dataset.assSollcopia); if (p && p.sollecito) { navigator.clipboard && navigator.clipboard.writeText(compila(p.sollecito.t, p.id)).catch(() => {}); cp.textContent = "Copiato ✓"; } return; }
  });
  // ---------- 🛰️ SENTINELLA PER PRATICA (v203): le novità degli albi dei Comuni vanno alle pratiche con l'immobile in quel Comune.
  // Se la riga nomina la via, il foglio o la particella dell'immobile diventa un compito «da controllare» con la riga come prova.
  function abbinaSentinelle(D) {
    if (!D || !Array.isArray(D.cambi)) return 0; let n = 0;
    const nn = (t) => normQ(String(t || "")).replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
    for (const p of PR.filter((x) => x.stato === "aperta" && (x.imm || {}).comune)) {
      const im = p.imm, com = nn(im.comune), via = nn(String(im.indirizzo || "").replace(/,?\s*\d+.*$/, ""));
      const visti = new Set(p.senVisti || []); let np = 0;
      for (const c of D.cambi.filter((x) => (x.sent === "comune" || x.sent === "comuni") && Date.now() - Date.parse(x.d) < 30 * 864e5 && nn(x.pnome).includes(com))) {
        (c.righe || []).forEach((r, i) => { const id = c.id + "-" + i; if (visti.has(id)) return; visti.add(id);
          const t = nn(r.t), tocca = (via.length >= 7 && via.includes(" ") && t.includes(via)) || (im.foglio && new RegExp("foglio\\s*" + im.foglio + "\\b").test(t) && im.particella && t.includes(String(im.particella)));
          if (!tocca && np >= 5) return; np++;
          (p.fatti = p.fatti || []).push({ t: `🛰️ ${c.pnome}: ${r.t.slice(0, 180)}${r.u ? " (" + r.u + ")" : ""}`, fig: p.fig, d: Date.now() });
          if (tocca) { (p.compiti = p.compiti || []).push({ t: `Controllare l'atto del Comune che riguarda l'immobile: ${r.t.slice(0, 120)}`, d: ymd(new Date()), prova: r.t, link: r.u || c.url, auto: true }); p.prio = 1; }
          n++; });
      }
      p.senVisti = [...visti].slice(-300);
    }
    if (n) { salvaLista(); aggiorna(); }
    return n;
  }
  window.abbinaSentinelle = abbinaSentinelle;
  // ---------- 💶 PARCELLA SUGGERITA (v203): una forbice di compenso per la pratica, con le voci e il perché.
  // Riferimenti verificati sul web (DM 17/06/2016 «parametri» dove si applica, prezzi di mercato in Campania) + i TUOI compensi
  // delle pratiche simili già fatte (campo «Il compenso che hai chiesto»). All'IA vanno solo dati anonimi.
  const paroleP = (t) => new Set(normQ(t).split(/[^a-z0-9]+/).filter((w) => w.length > 3));
  function simili(p) {
    const W = paroleP(p.titolo);
    return PR.filter((x) => x.id !== p.id && x.compenso > 0).map((x) => { const V = paroleP(x.titolo); return { x, s: [...W].filter((w) => V.has(w)).length }; }).filter((y) => y.s > 0).sort((a, b) => b.s - a.s).slice(0, 5);
  }
  async function parcella(pid) {
    const p = pratica(pid); if (!p || A.parcIn) return; A.parcIn = pid; aggiorna();
    try {
      const S = simili(p), im = p.imm || {};
      const r = await rispondi(`PRATICA: ${titoloAnon(p)}\nProfessionista: ${nomeFig(p.fig)}${(p.team || []).length ? " + " + p.team.map(nomeFig).join(", ") : ""}\nComune: ${im.comune || "provincia di Caserta"}${im.categoria ? ", categoria " + im.categoria : ""}${im.mq ? ", " + im.mq + " m²" : ""}\nCosa c'è da fare (dai fatti): ${maschera((p.fatti || []).slice(-8).map((f) => f.t).join("; "), p.id).slice(0, 900)}\n${S.length ? "COMPENSI CHE LO STUDIO HA CHIESTO PER PRATICHE SIMILI: " + S.map((y) => `${titoloAnon(y.x)} = ${y.x.compenso} €`).join("; ") : "Nessun compenso passato dello studio per pratiche simili."}`,
        { web: true, senzaStoria: true, sistema: `Sei il consulente dello studio per i compensi professionali. Proponi una FORBICE di compenso (minimo, consigliato, massimo, in euro, IVA e cassa escluse) per questa pratica privata in provincia di Caserta. Verifica sul web i riferimenti: DM 17/06/2016 (parametri) quando è applicabile come riferimento, tariffari o indagini degli ordini, prezzi medi di mercato in Campania per la stessa prestazione; dai molto peso ai compensi passati dello studio se ci sono. Aggiungi le spese vive prevedibili (diritti di segreteria, bolli, oneri catastali) separate. Rispondi SOLO con JSON: {"min":0,"consigliato":0,"max":0,"voci":[{"t":"voce","euro":0}],"spese":[{"t":"diritti...","euro":0}],"perche":"2-3 frasi","fonti":[{"t":"titolo","u":"https://..."}]}` });
      const j = jsonOk(r.testo), n = (x) => Math.max(0, Math.round(+x || 0));
      p.parcella = { min: n(j.min), cons: n(j.consigliato), max: n(j.max), voci: (j.voci || []).slice(0, 8).map((v) => ({ t: String(v.t || "").slice(0, 100), e: n(v.euro) })), spese: (j.spese || []).slice(0, 6).map((v) => ({ t: String(v.t || "").slice(0, 100), e: n(v.euro) })), perche: String(j.perche || "").slice(0, 500), fonti: (j.fonti || []).filter((f) => /^https?:\/\//.test(f.u || "")).slice(0, 4).concat((r.web || []).slice(0, 2).map((w) => ({ t: w.title, u: w.uri }))).slice(0, 5), simili: S.length, d: Date.now(), mod: r.modello || "" };
      salvaLista();
    } catch (e) { A.parcErr = e.message === "CHIAVE" ? "Serve una chiave IA (tocca 🔑)." : "Non ci sono riuscito adesso: riprova tra poco."; problema("Parcella suggerita", e); }
    finally { A.parcIn = null; aggiorna(); }
  }
  function bloccoParcella(p) {
    const x = p.parcella, eu = (v) => String(Math.round(+v || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ".") + " €";
    return `<details class="ass-fsez"${x ? " open" : ""}><summary>💶 Parcella suggerita ${x ? `<small>${eu(x.cons)}</small>` : ""}</summary>
      ${x ? `<p class="ass-nota">Forbice: <b>${eu(x.min)}</b> – <b>${eu(x.max)}</b>, consigliato <b>${eu(x.cons)}</b> (IVA e cassa escluse)${x.simili ? ` · tiene conto di ${x.simili} tue pratiche simili` : ""}.</p>
        ${x.voci.map((v) => `<div class="calc-riga"><span>${esc(v.t)}</span><b>${eu(v.e)}</b></div>`).join("")}${x.spese.length ? `<small class="ass-nota">Spese vive: ${x.spese.map((v) => esc(v.t) + " " + eu(v.e)).join(" · ")}</small>` : ""}
        <p class="ass-nota">💡 ${esc(x.perche)}</p>${x.fonti.length ? `<small class="ass-nota">Fonti: ${x.fonti.map((f) => `<a href="${esc(f.u)}" target="_blank" rel="noopener">${esc(String(f.t || f.u).slice(0, 50))}</a>`).join(" · ")}</small>` : ""}` : `<p class="ass-nota">Il tecnico propone quanto chiedere, con le voci e le fonti, guardando anche i compensi delle tue pratiche simili.</p>`}
      <label class="ass-campo"><small>Il compenso che hai chiesto (serve per le prossime proposte)</small><input type="number" inputmode="numeric" min="0" step="10" data-ass-compenso="${p.id}" value="${p.compenso || ""}" placeholder="es. 1200"></label>
      <button class="mini ass-si" data-ass-parcella="${p.id}"${A.parcIn ? " disabled" : ""}>${A.parcIn === p.id ? "⏳ Il tecnico sta calcolando…" : x ? "🔄 Ricalcola" : "💶 Suggeriscimi la parcella"}</button>${A.parcErr ? `<small class="ass-nota">⚠️ ${esc(A.parcErr)}</small>` : ""}</details>`;
  }
  document.addEventListener("click", (e) => { const b = e.target.closest("[data-ass-parcella]"); if (b) { A.parcErr = ""; parcella(b.dataset.assParcella); } });
  document.addEventListener("change", (e) => { const i = e.target.closest("[data-ass-compenso]"); if (i) { const p = pratica(i.dataset.assCompenso); if (p) { p.compenso = Math.max(0, Math.round(+i.value || 0)) || null; salvaLista(); } } });
  function capo() {
    const st = capoStato(), Pg = pagellaTecnici().filter((x) => x.guida || x.squadra || x.st14).sort((a, b) => b.voto - a.voto);
    if (!PR.length && !Pg.length) return "";
    const urg = PR.filter((p) => p.stato === "aperta" && p.prio === 1);
    const col = (v) => (v >= 70 ? "🟢" : v >= 40 ? "🟡" : "🔴");
    return `<div class="ass-docs ass-punto ass-capo"><div class="ass-fald-top"><b>🧑‍💼 Il capo dei tecnici</b><button class="mini" data-ass-capotog>${A.capoApri ? "Chiudi" : "Pagella"}</button></div>
      ${st.nota ? `<p class="ass-nota">${esc(st.nota)}</p>` : `<p class="ass-nota">Ogni giorno controlla chi ha studiato, valuta i tecnici e smista le pratiche per competenza e urgenza.</p>`}
      ${urg.length ? `<div class="ass-pu-b"><b>🔥 Prima di tutto <small>${urg.length}</small></b>${urg.slice(0, 3).map((p) => `<button class="ass-comp ass-comp-b" data-ass-vaip="${p.id}"><span><b>${esc(p.titolo)}</b><small>${esc((p.capo || {}).perche || "")}</small></span></button>`).join("")}</div>` : ""}
      ${bloccoSolleciti()}
      ${(st.righe || []).some((x) => x.nuovi.length) ? `<small class="ass-nota">👥 Squadre allargate oggi: ${(st.righe || []).filter((x) => x.nuovi.length).map((x) => `${esc((pratica(x.pid) || {}).titolo || "")} + ${x.nuovi.map(nomeFig).join(", ")}`).slice(0, 4).join(" · ")}</small>` : ""}
      ${A.capoApri ? `<div class="ass-capo-pg">${Pg.map((x) => `<div class="ass-comp"><span><b>${col(x.voto)} ${x.f.ic} ${esc(x.f.nome)} · ${x.voto}/100</b><small>${x.giorni == null ? "non ha mai studiato" : x.giorni === 0 ? "ha studiato oggi" : "ultimo studio " + x.giorni + " giorni fa"} · guida ${x.guida}, in squadra ${x.squadra}${x.ferme ? ` · ⚠️ ${x.ferme} ferme` : ""} · proposte serali ${x.seraBuone}/${x.sera}${x.lez ? ` · lezioni ${x.lez} (fiducia ${Math.round(x.lezFid * 100)}%)` : ""}${x.err ? ` · ${x.err} errori` : ""}</small></span></div>`).join("") || `<p class="ass-nota">Nessun tecnico al lavoro.</p>`}</div>` : ""}
      <button class="mini" data-ass-capoora${A.capoIn ? " disabled" : ""}>${A.capoIn ? "⏳ Il capo sta controllando…" : "🧑‍💼 Fai il giro adesso"}</button>${st.d ? ` <small class="ass-nota">ultimo giro ${new Date(st.d).toLocaleString("it-IT", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</small>` : ""}</div>`;
  }
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-ass-capotog]")) { A.capoApri = !A.capoApri; aggiorna(); return; }
    if (e.target.closest("[data-ass-capoora]")) { capoGiro(true); return; }
  });
  // ---------- ⚖️ VERIFICA DELLE NORME CITATE in un documento (notizie e Gazzetta già raccolte + ricerca web di Gemini) ----------
  const RE_NORMA = /\b(D\.\s?Lgs\.?|D\.\s?L\.|D\.\s?P\.\s?R\.|D\.\s?P\.\s?C\.\s?M\.|D\.\s?M\.|D\.\s?I\.|L\.\s?R\.(?:\s?Campania)?|Legge|L\.|Reg\.\s?\((?:CE|UE)\)|Regolamento\s\((?:CE|UE)\))\s*(?:(?:\d{1,2}\s+[a-zà-ù]+\s+(\d{4}),?\s*)?n\.?\s*)?(\d{1,4})\s*\/\s*(\d{2,4})?/gi;
  const RE_NORMA2 = /\b(D\.\s?Lgs\.?|D\.\s?P\.\s?R\.|D\.\s?M\.|Legge|L\.|D\.\s?L\.)\s+\d{1,2}\s+[a-zà-ù]+\s+(\d{4}),?\s*n\.\s*(\d{1,4})/gi;
  function normeCitate(t) {
    const out = new Map(), tipo = (x) => x.replace(/\s/g, "").replace(/^Legge$/i, "L.").replace(/^Regolamento/i, "Reg.");
    String(t || "").replace(RE_NORMA, (x, ti, a1, n, a2) => { const anno = a2 || a1; if (!anno) return x; const y = anno.length === 2 ? (+anno > 40 ? "19" : "20") + anno : anno; const k = `${tipo(ti)} ${n}/${y}`; if (!out.has(k)) out.set(k, { k, n, y }); return x; });
    String(t || "").replace(RE_NORMA2, (x, ti, y, n) => { const k = `${tipo(ti)} ${n}/${y}`; if (!out.has(k)) out.set(k, { k, n, y }); return x; });
    return [...out.values()].slice(0, 15);
  }
  const RE_CAMBIO = /modific|abrog|sostitu|proroga|prorogat|correttiv|integrativ|aggiorn|recepi|nuov[oa]|cambia|novit|riform|semplific|sospes|annullat|illegittim|incostituzional/i;
  // 📜 registro preparato ogni giorno dal bot da Normattiva (dati aperti): modifiche subite da ciascuna norma
  let REGN = null, regnCarica = false;
  function registroNorme() {
    if (!regnCarica) { regnCarica = true; fetch("data/norme.json", { cache: "no-cache" }).then((r) => (r.ok ? r.json() : null)).then((j) => { if (j && j.norme) { REGN = j; aggiorna(); } }).catch(() => {}); }
    return REGN;
  }
  setTimeout(registroNorme, 400);
  const kNorma = (k) => String(k || "").replace(/[\s.]/g, "").toLowerCase();
  function chiediNorma(x) {
    const m = /^(dlgs|dpr|l|dl|dpcm)(\d{1,4})\/(\d{4})$/.exec(kNorma(x.k)); if (!m) return;
    const ch = get("norme_chieste", {}), k = kNorma(x.k); if (ch[k] && Date.now() - ch[k] < 7 * 864e5) return; ch[k] = Date.now(); put("norme_chieste", ch);
    fetch("data/catasto/config.json").then((r) => r.json()).then((c) => c.topic_norme && fetch("https://ntfy.sh/" + c.topic_norme, { method: "POST", body: `${m[1]}|${m[3]}|${m[2]}` })).catch(() => {});
  }
  // ⚖️ v200: quando la domanda (o la pratica) cita una norma, i tecnici sanno se e quando è stata cambiata (registro Normattiva del bot)
  function normeRecenti(testo) {
    const RG = registroNorme(); if (!RG) return "";
    const L = normeCitate(testo).map((x) => [x, RG.norme[kNorma(x.k)]]).filter(([, R]) => R && (R.abrogata || (R.ultima && (Date.now() - Date.parse(R.ultima.d)) / 864e5 < 730))).slice(0, 6);
    if (!L.length) return "";
    return "\n\n=== MODIFICHE RECENTI ALLE NORME CITATE (da Normattiva, registro aggiornato ogni giorno) ===\n" + L.map(([x, R]) => R.abrogata ? `- ${R.breve || x.k}${R.nome ? " (" + R.nome + ")" : ""}: ABROGATA${R.abrogata_da ? " da " + R.abrogata_da : ""}.` : `- ${R.breve || x.k}${R.nome ? " (" + R.nome + ")" : ""}: modificata ${R.n_mod || "più"} volte; ultima modifica il ${new Date(R.ultima.d).toLocaleDateString("it-IT")} con ${R.ultima.atto}${(R.ultima.art || []).length ? " (articoli " + R.ultima.art.slice(0, 8).join(", ") + ")" : ""}${(R.eventi || []).slice(1, 3).map((e) => `; prima ancora il ${new Date(e.d).toLocaleDateString("it-IT")} con ${e.atto}`).join("")}.`).join("\n") + "\nSe la tua risposta si basa su queste norme, usa il testo VIGENTE dopo queste modifiche e dillo all'utente (es. «attenzione: l'articolo è stato cambiato il …»).";
  }
  function normeLocale(L) {
    const RG = registroNorme();
    L = L.map((x) => { const R = RG && RG.norme[kNorma(x.k)]; if (RG && !R && !(RG.non_trovate || []).includes(kNorma(x.k))) chiediNorma(x); const rec = !!(R && R.ultima && (Date.now() - Date.parse(R.ultima.d)) / 864e5 < 540); return { ...x, R, rec }; });
    const AN = state.anteprime || {};
    const fonti = [...(state.news || []).map((n) => ({ t: n.titolo + " " + (n.sintesi || "") + " " + ((AN[n.id] || {}).norme || []).join(" "), tit: n.titolo, d: String(n.pubblicata || n.visto || "").slice(0, 10), link: n.link, f: n.fonte_nome })), ...(((state.atti || {}).atti) || []).map((a) => ({ t: a.titolo + " " + (a.descr || ""), tit: a.titolo, d: a.data || "", link: a.link, f: "Gazzetta Ufficiale" }))];
    return L.map((x) => { const rx = new RegExp(`(\\b${x.n}\\s*/\\s*(${x.y}|${x.y.slice(2)})\\b)|(n\\.\\s*${x.n}\\b[^.]{0,40}${x.y})|(${x.y}[^.]{0,10}n\\.\\s*${x.n}\\b)`, "i");
      const H = fonti.filter((s2) => rx.test(s2.t) && RE_CAMBIO.test(s2.t)).sort((a, b) => b.d.localeCompare(a.d)).slice(0, 2); return { ...x, H }; });
  }
  async function verificaNormeWeb(p, i) {
    const m = msgsDi(p.id)[i]; if (!m) return; const L = normeCitate(compila(m.t, p.id, m.mid)); if (!L.length) return;
    const key = get(K.key, ""); if (!key) { m.vn = { err: "Serve la chiave di Gemini." }; aggiorna(); return; }
    m.vn = { attesa: true }; aggiorna();
    try {
      const lista = await modelli(key), mod = lista.find((x) => /flash/.test(x) && !/lite/.test(x)) || lista[0];
      const d = await chiama(key, mod, { contents: [{ role: "user", parts: [{ text: `Oggi è il ${new Date().toLocaleDateString("it-IT")}. Per ciascuna di queste norme italiane o europee, verifica con la ricerca web (preferisci Normattiva, Gazzetta Ufficiale, EUR-Lex, siti dei ministeri) se è ancora in vigore e se negli ultimi anni è stata modificata, sostituita, abrogata, prorogata o integrata in punti rilevanti per uno studio tecnico. Norme: ${L.map((x) => x.k).join("; ")}.\nRispondi SOLO con una riga per norma nel formato: NORMA | STATO (vigente / modificata / abrogata / sostituita / non so) | cosa è cambiato e da quando, con la norma che ha cambiato (massimo 25 parole). Non inventare: se non trovi conferme scrivi «non so».` }] }], tools: [{ google_search: {} }], generationConfig: { temperature: 0.1, maxOutputTokens: 2048 } });
      const c = (d.candidates || [])[0] || {}, testo = ((c.content || {}).parts || []).map((x) => x.text || "").join("");
      const fonti = (((c.groundingMetadata || {}).groundingChunks) || []).map((g) => g.web).filter(Boolean).slice(0, 6).map((w) => ({ t: w.title, u: w.uri }));
      const righe = testo.split("\n").map((r) => r.split("|").map((x) => x.replace(/\*\*/g, "").trim())).filter((r) => r.length >= 3 && /\d/.test(r[0])).map((r) => ({ k: r[0], st: r[1].toLowerCase(), nota: r.slice(2).join(" | ").slice(0, 300) }));
      m.vn = { d: Date.now(), righe, fonti }; salvaLista();
    } catch (e) { m.vn = { err: e.stato === 429 ? "Limite di Gemini raggiunto: riprova più tardi." : "Verifica non riuscita: riprova." }; }
    put("ass_p_" + p.id, msgsDi(p.id)); aggiorna();
  }
  function pannelloNorme(p, i) {
    const m = msgsDi(p.id)[i]; if (!m) return ""; const L = normeLocale(normeCitate(compila(m.t, p.id, m.mid))); if (!L.length) return "";
    const v = m.vn || {}, ic = (st) => (/abrog|sostitu/.test(st) ? "⛔" : /modific|prorog|integr/.test(st) ? "⚠️" : /vigent/.test(st) ? "✅" : "❔");
    return `<div class="ass-norme"><b>⚖️ Norme citate nel documento (${L.length})</b>${L.map((x) => { const w = (v.righe || []).find((r) => r.k.replace(/\s/g, "").toLowerCase().includes(`${x.n}/${x.y}`)); return `<div class="ass-norma"><span>${w ? ic(w.st) : x.R && x.R.abrogata ? "⛔" : x.H.length || x.rec ? "⚠️" : x.R ? "✅" : "•"} <b>${esc(x.k)}</b>${x.R && x.R.nome ? ` <small>${esc(x.R.nome)}</small>` : ""}</span>${x.R ? `<small>📜 Normattiva: ${x.R.abrogata ? `<b>abrogazione disposta</b>${x.R.abrogata_da ? " da " + esc(x.R.abrogata_da) : ""} (controlla da quando ha effetto) · ` : ""}${x.R.n_mod} modifiche${x.R.ultima ? `, l'ultima il ${esc(x.R.ultima.d.split("-").reverse().join("/"))} con ${esc(x.R.ultima.atto)}${(x.R.ultima.art || []).length ? " (" + esc(x.R.ultima.art.slice(0, 6).join(", ")) + ")" : ""}` : ""} · <a href="${esc(x.R.url)}" target="_blank" rel="noopener">testo vigente</a></small>` : ""}${w ? `<small>${esc(w.st)}: ${esc(w.nota)}</small>` : ""}${x.H.map((h) => `<small>📰 ${esc(h.d)} · <a href="${esc(h.link)}" target="_blank" rel="noopener">${esc(h.tit.slice(0, 110))}</a></small>`).join("")}</div>`; }).join("")}
      ${v.attesa ? `<small class="ass-nota">⏳ Controllo sul web…</small>` : v.err ? `<small class="ass-nota">⚠️ ${esc(v.err)}</small>` : v.d ? `<small class="ass-nota">Verificato sul web il ${new Date(v.d).toLocaleDateString("it-IT")}${(v.fonti || []).length ? ": " + v.fonti.map((f) => `<a href="${esc(f.u)}" target="_blank" rel="noopener">${esc(f.t || "fonte")}</a>`).join(", ") : ""}. Controlla sempre il testo vigente su Normattiva.</small>` : ""}
      <div class="ass-vbtn"><button class="mini ass-si" data-ass-vnorme="${i}"${v.attesa ? " disabled" : ""}>🔎 ${v.d ? "Ricontrolla" : "Verifica"} sul web (1 domanda)</button>${(v.righe || []).some((r) => /modific|abrog|sostitu|prorog|integr/.test(r.st)) || L.some((x) => x.H.length || x.rec || (x.R && x.R.abrogata)) ? `<button class="mini" data-ass-naggiorna="${i}">✏️ Aggiorna il documento</button>` : ""}</div></div>`;
  }

  // ---------- 💡 OPPORTUNITÀ: novità recenti che possono servire a una pratica (calcolo sul telefono, senza IA) ----------
  const OPP_RX = /band[oi]|contribut|incentiv|detrazion|bonus|agevolaz|credito d.imposta|fondo|finanziament|proroga|rinvi|semplific|esonero|esenzion|deroga|sanatoria|salva casa|condono|nuov[ao] (legge|decreto|norma|modulo|procedura)|decreto|circolare|chiariment|interpello|risposta|scadenz|termine|obbligo|novità/i;
  const OPP_AREE = ["bonus", "imprese", "edilizia", "catasto", "energia", "appalti", "sicurezza", "prevenzione", "casa_fisco", "strutture", "ambiente", "antincendio", "immobiliare", "dichiarazioni", "lavoro"];
  let oppStato = { n: -1, df: null, cache: {} };
  function frequenze() {
    const N = (state.news || []).filter((n) => n.nicchia === "edilizia" || !n.nicchia);
    if (oppStato.n === N.length && oppStato.df) return oppStato.df;
    const df = new Map(); N.slice(0, 1500).forEach((n) => new Set(parole(n.titolo + " " + (n.sintesi || ""))).forEach((w) => df.set(w, (df.get(w) || 0) + 1)));
    oppStato = { n: N.length, df, tot: Math.min(N.length, 1500), cache: {} }; return df;
  }
  function testoPratica(p) {
    const M = msgsDi(p.id), im = p.imm || {};
    return [p.titolo, Object.keys(p.moduli || {}).map((k) => (MOD()[k] || {}).nome || k).join(" "), p.note, im.categoria, (p.fatti || []).slice(-20).map((f) => f.t).join(" "), (p.decisioni || []).map((d) => d.t).join(" "), M.filter((m) => m.r === "u").slice(-10).map((m) => m.t).join(" ")].join(" ");
  }
  // 🧠 con il modello locale degli abbinamenti, ogni minuto ricalcola quali novità somigliano a quali pratiche
  setInterval(async () => {
    if (document.hidden || window.Leggera() || !window.Locale || !Locale.attivo("emb") || A.attesa || window._locBusy) return; // v376: mai a pagina nascosta, e solo se le novità o le pratiche sono cambiate
    if (Locale.puoLavorare && !(await Locale.puoLavorare())) return; // 🔋 v229: batteria sotto il 20% e non in carica → aspetta
    window._locBusy = true;
    try {
      const N = (state.news || []).filter((n) => (n.nicchia === "edilizia" || !n.nicchia) && Date.now() - Date.parse(n.pubblicata || n.visto) < 30 * 864e5).slice(0, 150);
      const sig = N.length + ":" + (N[0] || {}).id + ":" + PR.reduce((s, x) => s + (x.agg || 0), 0); if (sig === window._abbSig) return; window._abbSig = sig;
      for (const p of PR.filter((x) => x.stato === "aperta" && !x.corso)) { await Locale.abbina(p.id, testoPratica(p).slice(0, 1500), N); }
      oppStato.cache = {};
    } catch (e) {} finally { window._locBusy = false; }
  }, 5 * 60000);
  function oppPer(p) {
    if (!p || p.stato !== "aperta" || p.corso || !(state.news || []).length) return [];
    const df = frequenze(), key = p.id + ":" + (p.agg || 0) + ":" + ((p.opp || {}).no || []).length + ":" + ((p.opp || {}).chiesti || []).length;
    if (oppStato.cache[key]) return oppStato.cache[key];
    const testo = testoPratica(p), im = p.imm || {}, SM = (window.Locale && Locale.sim(p.id)) || {};
    const lim = Math.max(8, oppStato.tot * 0.03), P = new Set(parole(testo).filter((w) => w.length > 3 && (df.get(w) || 0) <= lim));
    if (P.size < 2) return (oppStato.cache[key] = []);
    const NP = new Set(normeCitate(testo).map((x) => kNorma(x.k))), AN = state.anteprime || {};
    const no = new Set([...((p.opp || {}).no || []), ...((p.opp || {}).chiesti || [])]), da = Math.max(Date.now() - 60 * 864e5, (p.creata || 0) - 30 * 864e5), fi = FIGURE.find((x) => x.id === p.fig) || { prof: [] };
    const out = (state.news || []).filter((n) => (n.nicchia === "edilizia" || !n.nicchia) && !no.has(n.id) && Date.parse(n.pubblicata || n.visto) >= da && !dubbia(n)).map((n) => {
      const an = AN[n.id] || {}, nn = (an.norme || []).filter((k) => NP.has(kNorma(k)));
      const wt = parole(n.titolo), wb = parole(n.sintesi || ""), com = [...new Set([...wt, ...wb].filter((w) => P.has(w)))];
      const sm = SM[n.id] || 0, bonusSm = sm >= 0.87 ? 2 : sm >= 0.84 ? 1 : 0;
      if (com.length + nn.length * 2 + bonusSm < 2) return null;
      let sc = com.reduce((s2, w) => s2 + (wt.includes(w) ? 1.5 : 1), 0) + nn.length * 2 + bonusSm;
      if ((an.scad || []).length) sc += 0.5;
      const utile = OPP_RX.test(n.titolo) || (n.aree || []).some((a) => OPP_AREE.includes(a));
      if (!utile) return null;
      if (n.normativa) sc += 0.5; if (n.tipo === "ufficiale") sc += 0.5; if ((n.prof || []).some((x) => fi.prof.includes(x))) sc += 0.5;
      if (n.luogo && im.comune) sc += 0.5;
      return sc >= 3.5 ? { n, sc, com: [...nn, ...com].slice(0, 4), scad: (an.scad || [])[0], euro: (an.euro || [])[0] } : null;
    }).filter(Boolean).sort((a, b) => b.sc - a.sc).slice(0, 3);
    return (oppStato.cache[key] = out);
  }
  // 📣 il tecnico di riferimento avvisa da solo in chat quando esce una novità che tocca la pratica (verificata sul web)
  function figPerNotizia(p, n) {
    const team = [p.fig, ...(p.team || [])], ff = team.map((id) => FIGURE.find((x) => x.id === id)).filter(Boolean);
    return (ff.find((f) => (n.prof || []).some((x) => (f.prof || []).includes(x))) || ff[0] || {}).id || p.fig;
  }
  function avvisoNovita(pid) {
    const p = pratica(pid); if (!p || A.attesa || A.aperta !== pid || !haIA() || get("ass_avvisi", "si") !== "si") return;
    const oggi = new Date().toISOString().slice(0, 10); p.opp = p.opp || {}; if ((p.opp.giorni || {})[oggi] >= 2) return;
    const fatti = new Set([...(p.opp.avvisati || []), ...(p.opp.no || [])]);
    const x = oppPer(p).find((o) => !fatti.has(o.n.id) && Date.now() - Date.parse(o.n.pubblicata || o.n.visto) < 7 * 864e5); if (!x) return;
    const n = x.n, an = (state.anteprime || {})[n.id] || {}, fig = figPerNotizia(p, n);
    p.opp.avvisati = [...(p.opp.avvisati || []), n.id].slice(-100); p.opp.giorni = { [oggi]: ((p.opp.giorni || {})[oggi] || 0) + 1 }; salvaLista();
    const quando = String(n.pubblicata || n.visto || "").slice(0, 10);
    invia(`📣 AVVISO SPONTANEO IN RIUNIONE. È uscita ${quando === oggi ? "oggi" : "il " + quando.split("-").reverse().join("/")} questa novità: «${n.titolo}» (${n.fonte_nome || "fonte"}: ${n.link})${(an.norme || []).length ? ". Norme citate: " + an.norme.join(", ") : ""}${(an.scad || []).length ? ". Scadenze: " + an.scad.map((y) => y.c + " " + y.d).join(", ") : ""}${(an.euro || []).length ? ". Importi: " + an.euro.join(", ") : ""}.
Verifica con la ricerca web il testo ufficiale (Gazzetta, Normattiva, ente che l'ha emanata). Se riguarda davvero questa pratica, intervieni tu per primo come farebbe un collega in ufficio: «Attenzione, è uscita…». Spiega in modo concreto cosa cambia PER QUESTA PRATICA (parametri, limiti, importi, scadenze, documenti, procedura), da quando vale, articolo e norma esatti, cosa dobbiamo cambiare da oggi e chi se ne occupa. Se serve un collega, chiamalo. Se per questa pratica non cambia nulla scrivi solo: «Novità letta: per questa pratica non cambia nulla.» Non inventare nulla: se il testo ufficiale non è ancora disponibile dillo.`, { pid, fig, nascondi: true, web: true, queryWeb: n.titolo, novita: n.id, intervento: "novità del giorno" });
  }
  // 📣 SMISTAMENTO AUTOMATICO: ogni giorno gli assistenti leggono le novità e decidono da soli quali toccano le pratiche
  // (in corso e archiviate); il tecnico competente scrive in chat, verificando sul web, e arriva una notifica. L'utente non decide nulla.
  // istruzioni della segreteria che smista: le stesse per l'app e per lo SMISTATORE del Worker (v207)
  const sisSmist = () => `Sei la segreteria tecnica di uno studio multidisciplinare in provincia di Caserta. Ogni mattina leggi le novità e decidi, PRATICA PER PRATICA, quali la riguardano davvero: una norma o un bando che cambia un parametro, un limite, un importo, una scadenza, un documento o la procedura di quella pratica, oppure un'opportunità concreta per quel cliente (bonus, contributo, sanatoria, semplificazione). Per le pratiche ARCHIVIATE segnala solo ciò che tocca il lavoro già fatto o apre un seguito utile al cliente. Scarta tutto ciò che è generico, pubblicitario, di altre regioni senza effetto in Campania, o che ha solo parole in comune. Nel dubbio scarta. Per ogni collegamento scegli anche il LIVELLO: ${CRITERI_LIVELLO}.
Rispondi SOLO con righe nel formato: Pnumero | Nnumero | urgente|attenzione|info | perché la riguarda in una frase concreta. Al massimo 2 righe per pratica e 8 in tutto. Se niente riguarda le pratiche scrivi NESSUNA.`;
  async function smistamento(forza) {
    const oggi = new Date().toISOString().slice(0, 10), st = get("ass_smist", {});
    if (!forza && st.giorno === oggi) return; if (!haIA() || get("ass_avvisi", "si") !== "si" || A.attesa) return;
    const N = (state.news || []).filter((n) => (n.nicchia === "edilizia" || !n.nicchia) && Date.now() - Date.parse(n.pubblicata || n.visto) < 4 * 864e5 && !(st.lette || []).includes(n.id) && !dubbia(n))
      .sort((a, b) => (b.normativa || b.tipo === "ufficiale" ? 1 : 0) - (a.normativa || a.tipo === "ufficiale" ? 1 : 0) || Date.parse(b.pubblicata || b.visto) - Date.parse(a.pubblicata || a.visto)).slice(0, 40);
    const P = [...PR.filter((p) => p.stato === "aperta" && !p.corso), ...PR.filter((p) => p.stato !== "aperta" && !p.corso).sort((a, b) => (b.agg || 0) - (a.agg || 0)).slice(0, 10)].slice(0, 25);
    if (!N.length || !P.length) { put("ass_smist", { giorno: oggi, lette: (st.lette || []).slice(-400) }); return; }
    const AN = state.anteprime || {};
    const domanda = `PRATICHE DELLO STUDIO:\n${P.map((p, i) => `P${i + 1} [${p.stato === "aperta" ? "in corso" : "archiviata"}] ${nomeFig(p.fig)}: ${testoPratica(p).replace(/\s+/g, " ").slice(0, 380)}${(p.imm || {}).comune ? " · Comune: " + p.imm.comune : ""}`).join("\n")}\n\nNOVITÀ DEGLI ULTIMI GIORNI:\n${N.map((n, i) => `N${i + 1} ${n.titolo}${n.sintesi ? " – " + n.sintesi.slice(0, 160) : ""} (${n.fonte_nome || ""}, ${String(n.pubblicata || n.visto).slice(0, 10)})${(AN[n.id] || {}).norme ? " norme: " + AN[n.id].norme.join(", ") : ""}`).join("\n")}`;
    let r; try { r = await rispondi(domanda, { senzaStoria: true, sistema: sisSmist() }); } catch (e) { problema("Smistamento delle novità sulle pratiche", e); return; }
    const hit = [];
    String(r.testo || "").split("\n").forEach((riga) => { const m = /^\s*[-*•]?\s*P(\d+)\s*\|\s*N(\d+)\s*\|\s*(?:\**(urgente|attenzione|info\w*)\**\s*\|\s*)?(.+)$/i.exec(riga); if (!m) return; const p = P[+m[1] - 1], n = N[+m[2] - 1]; if (p && n && hit.filter((h) => h.p === p).length < 2) hit.push({ p, n, liv: livelloDa(m[3]) || "attenzione", perche: m[4].replace(/\*\*/g, "").slice(0, 300) }); });
    put("ass_smist", { giorno: oggi, lette: [...(st.lette || []), ...N.map((n) => n.id)].slice(-400), ultimi: hit.map((h) => ({ pid: h.p.id, nid: h.n.id, perche: h.perche, liv: h.liv })) });
    hit.sort((a, b) => LIVELLI[b.liv][2] - LIVELLI[a.liv][2]).slice(0, 8).forEach((h) => avvisoAuto(h.p, h.n, h.perche, h.liv));
  }
  function avvisoAuto(p, n, perche, liv) {
    liv = LIVELLI[liv] ? liv : "attenzione";
    p.opp = p.opp || {}; if ((p.opp.avvisati || []).includes(n.id)) return;
    p.opp.avvisati = [...(p.opp.avvisati || []), n.id].slice(-100); p.nuoviAvvisi = (p.nuoviAvvisi || 0) + 1; salvaLista();
    const an = (state.anteprime || {})[n.id] || {}, fig = figPerNotizia(p, n), arch = p.stato !== "aperta", quando = String(n.pubblicata || n.visto || "").slice(0, 10), oggi = new Date().toISOString().slice(0, 10);
    notificaLivello(liv, "avviso", titoloAnon(p), [maschera(perche, p.id), "👉 Il tecnico ne parla nella chat della pratica."], { pid: p.id, fonte: `${nomeFig(fig)} · ${n.fonte_nome || "fonte"}` });
    invia(`📣 AVVISO SPONTANEO IN RIUNIONE${arch ? " (pratica archiviata: valuta se serve un seguito)" : ""}. È uscita ${quando === oggi ? "oggi" : "il " + quando.split("-").reverse().join("/")} questa novità: «${n.titolo}» (${n.fonte_nome || "fonte"}: ${n.link})${(an.norme || []).length ? ". Norme citate: " + an.norme.join(", ") : ""}${(an.scad || []).length ? ". Scadenze: " + an.scad.map((y) => y.c + " " + y.d).join(", ") : ""}${(an.euro || []).length ? ". Importi: " + an.euro.join(", ") : ""}. La segreteria l'ha collegata a questa pratica perché: ${perche}
Verifica con la ricerca web il testo ufficiale (Gazzetta, Normattiva, ente che l'ha emanata). Intervieni tu per primo come un collega in ufficio: «Attenzione, è uscita…». Spiega in modo concreto cosa cambia PER QUESTA PRATICA (parametri, limiti, importi, scadenze, documenti, procedura), da quando vale, articolo e norma esatti, cosa dobbiamo fare da oggi e chi se ne occupa${arch ? "; essendo archiviata, di' se conviene ricontattare il cliente e perché" : ""}. Se serve un collega, chiamalo. Se verificando scopri che non cambia nulla scrivi solo: «Novità letta: per questa pratica non cambia nulla.» Non inventare nulla: se il testo ufficiale non è ancora disponibile dillo.`, { pid: p.id, fig, nascondi: true, web: true, queryWeb: n.titolo, novita: n.id, livello: liv, intervento: "novità del giorno" });
  }
  // 💰 SCHEDA VANTAGGI della pratica: bonus, agevolazioni, offerte, sconti, procedure convenienti, verificati sul web.
  // Ogni giorno l'app ne aggiorna alcune (prima le pratiche toccate dalle novità del giorno), e se trova qualcosa di nuovo manda una notifica.
  const VT_TIPI = { bonus: "🎁", detrazione: "🧾", contributo: "💶", credito: "🏦", agevolazione: "🤝", esenzione: "🆓", sconto: "🏷️", offerta: "🛒", procedura: "⚡", risparmio: "💡", guadagno: "📈", scadenza: "⏰" };
  const nVt = (t) => String(t || "").toLowerCase().replace(/[^a-z0-9àèéìòù ]/g, "").replace(/\s+/g, " ").trim().slice(0, 60);
  // 🔔 formato UNICO delle notifiche (uguale per il canale 📰 Notizie del bot e 🏢 Studio): vedi scripts/notifica.py
  // titolo «emoji Tipo · oggetto», testo con riga principale, punti «•», «👉 cosa fare», «— chi · fonte»; il tocco apre la pratica nell'app.
  // Il canale ntfy è pubblico per chi conosce il nome: mai nomi di clienti (titoli mascherati).
  const TIPI_NTFY = { sera: ["🌙", "Soluzione migliore", "crescent_moon"], vantaggio: ["💰", "Vantaggio per un cliente", "moneybag"], avviso: ["📣", "Novità per una pratica", "loudspeaker"], prova: ["🔔", "Prova", "bell"], funzionario: ["🧑‍⚖️", "Prova del funzionario", "judge"], amico: ["🤝", "Amico di fiducia", "handshake"] };
  function schedaNtfy(tipo, oggetto, righe, o = {}) {
    const [em, nome, tag] = TIPI_NTFY[tipo] || TIPI_NTFY.avviso, pulisci = (x) => String(x || "").replace(/\*\*/g, "").replace(/\s+/g, " ").trim();
    let titolo = `${em} ${nome}${oggetto ? " · " + pulisci(oggetto) : ""}`; if (titolo.length > 110) titolo = titolo.slice(0, 109).trim() + "…";
    const corpo = (righe || []).map(pulisci).filter(Boolean); if (o.fonte) corpo.push("— " + pulisci(o.fonte));
    const app = new URL(location.pathname, location.origin).href + (o.pid ? "?vai=pratica:" + encodeURIComponent(o.pid) : o.vai ? "?vai=" + encodeURIComponent(o.vai) : "");
    return { title: titolo, message: corpo.join("\n").slice(0, 3000) || titolo, tags: [tag], priority: o.prio || 3, click: o.link || app, actions: [...(o.link ? [{ action: "view", label: "🔗 Leggi la fonte", url: o.link, clear: true }] : []), { action: "view", label: "📱 Apri nell'app", url: app, clear: true }] };
  }
  const titoloAnon = (p) => maschera(p.titolo, p.id).replace(/\s*[–-]\s*(\{\{[^}]+\}\}|\[[^\]]+\])/g, "").replace(/(\{\{[^}]+\}\}|\[[^\]]+\])\s*[–-]\s*/g, "").replace(/\{\{[^}]+\}\}|\[(?:nome|cliente)\]/g, "").trim().slice(0, 70) || "una pratica";
  function notifica(tipo, oggetto, righe, o = {}) {
    // v347: con ntfy spento (scelta di Francesco) l'avviso arriva come notifica dell'app; Telegram lo manda l'ufficio H24
    if (window.Notifiche && !window.Notifiche.cfg().ntfy) { window.Notifiche.locale(tipo, titoloAnon && typeof oggetto === "object" ? titoloAnon(oggetto) : String(oggetto), righe); return; }
    fetch("data/catasto/config.json").then((x) => x.json()).then((c) => c.topic_avvisi && fetch("https://ntfy.sh/", { method: "POST", body: JSON.stringify(Object.assign({ topic: c.topic_avvisi }, schedaNtfy(tipo, oggetto, righe, o))) })).catch(() => {});
  }
  window._schedaNtfy = schedaNtfy; window._titoloAnon = (p) => titoloAnon(p);

  async function vantaggi(pid, manuale, tentativo = 0) {
    const p = pratica(pid); if (!p || p.corso || !haIA() || (A.vtIn = A.vtIn || {})[pid]) return false;
    if (A.attesa && !manuale) return false;
    const vt = p.vant = p.vant || { voci: [], no: [] }, im = p.imm || {}, AN = state.anteprime || {};
    const N = (state.news || []).filter((n) => Date.now() - Date.parse(n.pubblicata || n.visto) < 60 * 864e5 && !dubbia(n) && (OPP_RX.test(n.titolo + " " + (n.sintesi || "")) || (n.aree || []).includes("bonus")))
      .sort((a, b) => Date.parse(b.pubblicata || b.visto) - Date.parse(a.pubblicata || a.visto)).slice(0, 30);
    const gia = (vt.voci || []).map((v) => `- ${v.tit}`).join("\n"), no = (vt.no || []).join("; ");
    const vecchio = A.lavoro; A.lavoro = pid; A.vtIn[pid] = true; if (A.aperta === pid) aggiorna();
    try {
      const domanda = `PRATICA (professionista: ${nomeFig(p.fig)}${(p.team || []).length ? ", squadra: " + p.team.map(nomeFig).join(", ") : ""}):\n${maschera(testoPratica(p), pid).replace(/\s+/g, " ").slice(0, 2500)}${im.comune ? "\nComune dell'immobile: " + im.comune + " (Campania)" : ""}${im.categoria ? "\nCategoria catastale: " + im.categoria : ""}
\nNOVITÀ RACCOLTE DALL'APP NEGLI ULTIMI 60 GIORNI (bonus, bandi, incentivi, semplificazioni):\n${N.map((n, i) => `N${i + 1} ${String(n.pubblicata || n.visto || "").slice(0, 10)} · ${n.fonte_nome || ""}: ${n.titolo}${(AN[n.id] || {}).scad ? " · scadenze: " + AN[n.id].scad.join(", ") : ""} (${n.link})`).join("\n") || "nessuna"}
${gia ? "\nVANTAGGI GIÀ SEGNALATI (ricontrollali: tienili se valgono ancora, aggiorna importi e scadenze, togli quelli scaduti):\n" + gia : ""}${no ? "\nIL TITOLARE HA DETTO CHE NON INTERESSANO: " + no : ""}`;
      const r = await rispondi(domanda, { senzaStoria: true, web: true, queryWeb: `bonus detrazioni contributi agevolazioni ${new Date().getFullYear()} ${maschera(p.titolo, pid).replace(/–.*$/, "")} ${im.comune || "Campania"}`, sistema: `Sei il consulente più sveglio di uno studio tecnico multidisciplinare in provincia di Caserta: «scaltro come una volpe», aggiornato ogni giorno. Il tuo compito: per QUESTA pratica e QUESTO cliente trova TUTTO quello che si può sfruttare per risparmiare, guadagnare o fare meglio: bonus edilizi ed energetici, detrazioni fiscali, contributi e bandi (Stato, Regione Campania, Comune, GSE, Camera di commercio, UE), crediti d'imposta, agevolazioni (prima casa, giovani, under 36, imprese, agricoltura), esenzioni, procedure semplificate o più rapide, sconti e offerte (fornitori, energia, assicurazioni, materiali), modi per valorizzare l'immobile, scadenze da non perdere.
Oggi è il ${oggi()}. VERIFICA OGNI VOCE CON LA RICERCA WEB su fonti ufficiali (Agenzia delle Entrate, GSE, ENEA, MIMIT, MASE, Regione Campania, Gazzetta Ufficiale, Normattiva, Comune) e controlla che sia ANCORA IN VIGORE oggi, con importi e scadenze aggiornati. Niente invenzioni: se non trovi conferma, non metterla.
Usa anche le novità raccolte dall'app (citale col codice N). Tieni conto dei dati della pratica: se manca un dato decisivo (es. ISEE, età, regime fiscale), metti la voce e scrivi nel campo "serve" cosa chiedere al cliente.
Rispondi SOLO con un array JSON (senza testo prima o dopo), da 0 a 10 voci, le più convenienti prima. Ogni voce:
{"tit":"nome breve","tipo":"bonus|detrazione|contributo|credito|agevolazione|esenzione|sconto|offerta|procedura|risparmio|guadagno|scadenza","quanto":"importo o percentuale o risparmio stimato","perche":"perché vale per questa pratica, in 1-2 frasi","come":"cosa fare, a chi chiedere, entro quando","scad":"scadenza o vuoto","serve":"dati da chiedere al cliente o vuoto","fonte":"nome della fonte ufficiale","link":"URL della fonte","n":"codice N se viene da una novità dell'app, o vuoto"}` });
      const t = String(r.testo || ""), j = t.slice(t.indexOf("["), t.lastIndexOf("]") + 1);
      let L = []; try { L = JSON.parse(j); } catch (e) { if (manuale) A.vtErr = "L'IA ha risposto in un formato sbagliato: riprova."; else problema("Scheda Vantaggi di una pratica", new Error("risposta dell'IA in formato sbagliato")); return false; }
      const q = pratica(pid); if (!q || !Array.isArray(L)) return false;
      const prima = new Set((vt.voci || []).map((v) => nVt(v.tit))), webOk = (r.web || []).length > 0;
      const ora = Date.now(), noSet = new Set((vt.no || []).map(nVt));
      const voci = L.filter((v) => v && v.tit && !noSet.has(nVt(v.tit))).slice(0, 10).map((v) => {
        const nn = /^N(\d+)$/i.exec(String(v.n || "").trim()), nw = nn ? N[+nn[1] - 1] : null, old = (vt.voci || []).find((x) => nVt(x.tit) === nVt(v.tit));
        return { tit: String(v.tit).slice(0, 120), tipo: VT_TIPI[v.tipo] ? v.tipo : "agevolazione", quanto: String(v.quanto || "").slice(0, 120), perche: String(v.perche || "").slice(0, 400), come: String(v.come || "").slice(0, 400), scad: String(v.scad || "").slice(0, 60), serve: String(v.serve || "").slice(0, 200), fonte: String(v.fonte || (nw && nw.fonte_nome) || "").slice(0, 80), link: /^https?:\/\//.test(v.link || "") ? v.link : nw ? nw.link : "", da: old ? old.da : ora, nuovo: old ? old.nuovo : !prima.size ? false : true };
      });
      // 🔍 doppio controllo: una seconda IA diversa ricontrolla ogni voce; quelle in dubbio restano ma con l'avviso, e non fanno suonare il telefono
      let ctrl = null;
      if (voci.length && get("ass_doppio", true)) {
        try {
          const c = await doppioControllo(voci.map((v, i) => `V${i + 1} ${v.tit} — ${v.quanto || "-"} — ${v.perche} — scadenza: ${v.scad || "-"} — fonte: ${v.fonte} ${v.link}`).join("\n"), { evita: r.modello, max: 10, queryWeb: `${voci.slice(0, 3).map((v) => v.tit).join(" ")} ${new Date().getFullYear()} requisiti scadenza`, extra: "\nIl testo è un elenco di vantaggi V1, V2…: ogni riga «- » deve iniziare col codice della voce che non torna, es. «- V2: il bonus è scaduto il 31/12/2025»." });
          voci.forEach((v, i) => { const pr = c.punti.find((x) => new RegExp("^V" + (i + 1) + "\\b", "i").test(x)); v.ctrl = pr ? "dubbio" : c.esito === "?" ? "" : "ok"; v.ctrlN = pr ? pr.replace(/^V\d+\s*[:\-–]?\s*/i, "") : ""; });
          ctrl = { esito: c.esito, mod: c.mod, web: c.web, d: c.d };
        } catch (e) { if (e.message === "ANNULLATO") throw e; problema("Doppio controllo dei vantaggi", e); }
      }
      const nuove = voci.filter((v) => !prima.has(nVt(v.tit)));
      q.vant = { voci, no: vt.no || [], t: ora, web: webOk, modello: r.modello || "", ctrl, fonti: (r.web || []).slice(0, 8).map((w) => ({ t: w.title, u: w.uri })) };
      // livello: urgente se una voce confermata scade entro 30 giorni (il telefono suona), altrimenti attenzione (arriva in silenzio)
      const livV = (L) => L.some((v) => v.ctrl !== "dubbio" && scadeEntro(v.scad, 30)) ? "urgente" : "attenzione", sicure = (L) => L.filter((v) => v.ctrl !== "dubbio");
      if (prima.size && nuove.length) { q.vant.nuovi = (vt.nuovi || 0) + nuove.length; q.nuoviAvvisi = (q.nuoviAvvisi || 0) + 1; if (sicure(nuove).length) notificaLivello(livV(nuove), "vantaggio", titoloAnon(q), [...sicure(nuove).slice(0, 4).map((v) => "• " + v.tit + (v.quanto ? " (" + v.quanto + ")" : "") + (v.scad ? " · entro " + v.scad : "")), "👉 Guarda la scheda 💰 Vantaggi della pratica."], { pid: q.id, fonte: "verificato sul web e col doppio controllo" }); }
      else if (!prima.size && voci.length && !manuale) { q.vant.nuovi = voci.length; q.nuoviAvvisi = (q.nuoviAvvisi || 0) + 1; if (sicure(voci).length) notificaLivello(livV(voci), "vantaggio", titoloAnon(q), [...sicure(voci).slice(0, 4).map((v) => "• " + v.tit + (v.quanto ? " (" + v.quanto + ")" : "") + (v.scad ? " · entro " + v.scad : "")), "👉 Guarda la scheda 💰 Vantaggi della pratica."], { pid: q.id, fonte: "verificato sul web e col doppio controllo" }); }
      salvaLista(); risolto("Scheda Vantaggi di una pratica", "Vantaggi del giorno"); return true;
    } catch (e) {
      if (manuale) A.vtErr = e.message === "CHIAVE" ? "Serve una chiave IA (tocca 🔑)." : "Non sono riuscito a cercare adesso: riprova tra poco.";
      // v208: senza rete o con l'IA lenta non si segna subito il problema: si riprova da soli (appena torna la rete, o tra 3 minuti), al massimo 2 volte
      else if (tentativo < 2 && e.message !== "ANNULLATO" && (e.stato === 408 || /Failed to fetch|NetworkError|TEMPO|Load failed/i.test(e.message || "") || navigator.onLine === false)) riprovaVantaggi(pid, tentativo + 1);
      else problema("Scheda Vantaggi di una pratica", e);
      return false;
    }
    finally { A.lavoro = vecchio; delete A.vtIn[pid]; aggiorna(); }
  }
  function riprovaVantaggi(pid, n) {
    const via = () => { quandoLibero(() => vantaggi(pid, false, n).catch((e) => problema("Scheda Vantaggi di una pratica", e))); };
    if (navigator.onLine === false) window.addEventListener("online", () => setTimeout(via, 20000), { once: true }); else setTimeout(via, 3 * 60000);
  }
  // una volta al giorno: prima le pratiche toccate dalle novità del giorno, poi quelle senza scheda, poi le più vecchie (max 3 al giorno per non finire Gemini)
  async function vantaggiGiorno() {
    const oggi = new Date().toISOString().slice(0, 10), st = get("ass_vant_g", {}); if (st.giorno === oggi && (st.fatte || 0) >= 10) return;
    if (!haIA() || A.attesa || get("ass_avvisi", "si") !== "si") return;
    const fatte = st.giorno === oggi ? st.fatte || 0 : 0, toccate = new Set(((get("ass_smist", {}).ultimi) || []).map((x) => x.pid));
    const P = PR.filter((p) => p.stato === "aperta" && !p.corso && !(A.vtIn || {})[p.id] && !((p.vant || {}).t > Date.now() - 20 * 36e5))
      .sort((a, b) => (toccate.has(b.id) - toccate.has(a.id)) || (!b.vant - !a.vant) || ((a.vant || {}).t || 0) - ((b.vant || {}).t || 0));
    const p = P.find((x) => toccate.has(x.id) || !x.vant || Date.now() - (x.vant.t || 0) > 6 * 864e5); if (!p) { put("ass_vant_g", { giorno: oggi, fatte: 10 }); return; }
    put("ass_vant_g", { giorno: oggi, fatte: fatte + 1 });
    await vantaggi(p.id, false);
  }
  window._vantaggi = vantaggi; window._vantaggiGiorno = vantaggiGiorno;
  setTimeout(() => { vantaggiGiorno().catch((e) => problema("Vantaggi del giorno", e)); }, 90000);

  // ==================== 🤖 SQUADRA DEI CERVELLI (v207) ====================
  // Non un cervello unico ma tanti piccoli cervelli, ognuno con un mestiere, coordinati dal CERVELLO CAPO.
  // Ognuno lavora dove conviene: GitHub (notizie, anti-bufala, norme), ☁️ Cloudflare (smistatore ogni ora, anche ad app chiusa),
  // 📱 telefono (tutto quello che tocca i dati veri dei clienti). Si parlano scrivendo nei fatti delle pratiche, nel cervello
  // dello studio e nelle schede, sempre con DATA e FONTE. All'IA vanno solo dati anonimi (segnaposto).
  // ---------- 🛡️ ANTI-BUFALA: stesse regole di scripts/bufale.py (il bot scrive già n.dubbia; qui il ricalcolo per sicurezza) ----------
  const RX_BUF_P = /pesce d.aprile|\bbufal|notizia falsa|\bsmentit/i;
  const RX_BUF_S = [/senza precedenti/i, /rivoluzion/i, /clamoros/i, /incredibil/i, /\bin \d+ (secondi|minuti)\b/i, /\baddio (a|al|alla|ai|agli)\b/i, /\bchoc\b|\bshock\b/i, /mai vist/i, /miracol/i, /\bsvolta storica\b/i, /tutti (devono|dovranno)/i, /\bgratis per tutti\b/i];
  function dubbia(n) {
    if (!n) return ""; if (n.dubbia) return n.dubbia; if (n.tipo === "ufficiale") return "";
    const t = (n.titolo || "") + " " + (n.sintesi || ""), m = [];
    if (String(n.pubblicata || n.visto || "").slice(5, 10) === "04-01") m.push("uscita il 1° aprile: può essere un pesce d'aprile");
    if (RX_BUF_P.test(n.titolo || "")) m.push("il titolo parla di bufala o smentita");
    if (RX_BUF_S.filter((r) => r.test(t)).length >= 2) m.push("toni sensazionali");
    return m.join("; ");
  }
  window.notiziaDubbia = dubbia;

  // ---------- ⚖️ NORME CON LA DATA: cosa è cambiato da quando la pratica è partita (registro Normattiva del bot) ----------
  const dIt = (t) => new Date(t).toLocaleDateString("it-IT");
  function normeDellaPratica(p) {
    const testi = [testoPratica(p), ...msgsDi(p.id).filter((m) => m.doc).slice(-6).map((m) => m.t), ...((p.ckn || {}).voci || []).map((v) => v.norma || "")].join(" ");
    return normeCitate(testi);
  }
  function cambiateDopo(p) {
    const RG = registroNorme(); if (!RG) return [];
    const da = p.creata || p.d || 0, out = [];
    normeDellaPratica(p).forEach((x) => { const R = RG.norme[kNorma(x.k)]; if (!R) return;
      (R.eventi || []).filter((e) => Date.parse(e.d) > da).forEach((e) => out.push({ k: R.k, breve: R.breve || x.k, nome: R.nome || "", d: e.d, atto: e.atto, art: e.art || [] }));
      if (R.abrogata && !out.some((o) => o.k === R.k && o.abrog)) out.push({ k: R.k, breve: R.breve || x.k, nome: R.nome || "", d: (R.ultima || {}).d || "", atto: R.abrogata_da || "atto di abrogazione", art: [], abrog: true }); });
    return out.sort((a, b) => String(b.d).localeCompare(String(a.d)));
  }
  // il cervello delle NORME scrive nei fatti della pratica ogni cambio arrivato dopo l'apertura, con le date (una volta sola)
  function cervelloNorme() {
    let n = 0;
    PR.filter((p) => p.stato === "aperta" && !p.corso).forEach((p) => {
      const visti = new Set(p.nrmVisti || []);
      cambiateDopo(p).forEach((c) => { const id = c.k + "@" + c.d; if (visti.has(id)) return; visti.add(id); n++;
        (p.fatti = p.fatti || []).push({ t: `⚖️ ${c.abrog ? "Abrogazione disposta per" : "Dal " + c.d.split("-").reverse().join("/") + " è cambiato"} ${c.breve}${c.nome ? " (" + c.nome + ")" : ""} con ${c.atto}${c.art.length ? " (" + c.art.slice(0, 4).join(", ") + ")" : ""}. La pratica era partita il ${dIt(p.creata || p.d || Date.now())}: va controllato quale versione si applica.`, fig: p.fig, d: Date.now(), norma: c.k, dal: c.d });
        if (p.ckn && !p.ckn.vecchia && Date.parse(c.d) > (p.ckn.d || 0) && normeCitate((p.ckn.voci || []).map((v) => v.norma).join(" ")).some((y) => kNorma(y.k) === c.k)) p.ckn.vecchia = `${c.breve} è cambiato il ${c.d.split("-").reverse().join("/")}`; });
      p.nrmVisti = [...visti].slice(-200);
    });
    if (n) salvaLista();
    return n;
  }
  function istrDate(p) {
    const C = cambiateDopo(p).slice(0, 6), quando = dIt(p.creata || p.d || Date.now());
    return `\n\n=== DATE CHE CONTANO (cervello delle norme) ===\nLa pratica è partita il ${quando}.${C.length ? " Da allora sono cambiate:\n" + C.map((c) => `- ${c.breve}${c.nome ? " (" + c.nome + ")" : ""}: ${c.abrog ? "abrogazione disposta" : "modificata il " + c.d.split("-").reverse().join("/")} con ${c.atto}${c.art.length ? " (" + c.art.slice(0, 5).join(", ") + ")" : ""}`).join("\n") + "\nDi' sempre quale versione si applica: di regola quella in vigore quando la pratica viene presentata o il titolo si forma, salvo norme transitorie; se non è ancora presentata vale quella di oggi." : " Dal registro di Normattiva non risultano cambi alle norme citate."}\nLe regole del cervello dello studio hanno una data «valida dal»: se una è stata sostituita dopo l'apertura della pratica, dillo.`;
  }

  // ---------- 🏛️ CERVELLO DEI COMUNI: una scheda per ogni comune dei clienti (regolamento, piano, sportello, oneri), verificata sul web ----------
  const kCom = (c) => normQ(String(c || "")).replace(/[^a-z ]/g, " ").replace(/\s+/g, " ").trim();
  const COMUNI_VOCI = [["regolamento", "📘", "Regolamento edilizio"], ["piano", "🗺️", "Piano urbanistico"], ["sue", "🏢", "Sportello edilizia (SUE)"], ["oneri", "💶", "Oneri e diritti"], ["vincoli", "⛰️", "Vincoli frequenti"], ["note", "📝", "Da sapere"]];
  function comuniDaSeguire() { const S = new Map([["caserta", "Caserta"]]); PR.filter((p) => !p.corso && (p.imm || {}).comune).forEach((p) => { const k = kCom(p.imm.comune); if (k && !S.has(k)) S.set(k, p.imm.comune); }); return S; }
  // istruzioni del cervello dei Comuni: le stesse per il telefono e per l'ufficio H24 su Cloudflare
  const sisComuni = () => `Sei il cervello dei COMUNI di uno studio tecnico in provincia di Caserta. Per il Comune indicato prepara una scheda pratica per chi presenta pratiche edilizie (CILA, SCIA, permesso di costruire, sanatorie, agibilità). VERIFICA TUTTO CON LA RICERCA WEB e preferisci il sito ufficiale del Comune, l'albo pretorio, la Regione Campania e l'Amministrazione trasparente. Se un dato non lo trovi su una fonte ufficiale, lascia il campo vuoto: non inventare.
Rispondi SOLO con un oggetto JSON:
{"regolamento":{"t":"nome e data di approvazione del regolamento edilizio vigente (es. RUEC approvato con delibera n. … del …)","u":"link"},
"piano":{"t":"strumento urbanistico vigente (PUC/PRG/PdF), anno, eventuali varianti o PUC in adozione","u":"link"},
"sue":{"t":"come si presentano le pratiche (portale telematico, PEC, sportello) e a chi","u":"link"},
"oneri":{"t":"oneri di urbanizzazione, costo di costruzione e diritti di segreteria: delibera e importi principali se li trovi","u":"link"},
"vincoli":["vincoli frequenti nel territorio (paesaggistico, idrogeologico PSAI, sismico, siti UNESCO, centro storico…) in frasi brevi"],
"note":["cose utili da sapere per lavorare con questo Comune (moduli propri, prassi, tempi, novità recenti)"],
"fonti":[{"t":"titolo","u":"link"}]}`;
  function applicaComune(nome, j, meta) {
    const k = kCom(nome), C = get("ass_comuni", {}), prima = !!C[k];
    const lk = (x) => (x && /^https?:\/\//.test(x.u || "") ? x.u : ""), vv = (x) => (x && typeof x === "object" && !Array.isArray(x) ? { t: String(x.t || "").slice(0, 400), u: lk(x) } : { t: "", u: "" });
    C[k] = { nome, d: meta.d || Date.now(), web: !!meta.web, mod: meta.mod || "", h24: !!meta.h24, regolamento: vv(j.regolamento), piano: vv(j.piano), sue: vv(j.sue), oneri: vv(j.oneri), vincoli: (Array.isArray(j.vincoli) ? j.vincoli : []).map((x) => String(x).slice(0, 200)).slice(0, 6), note: (Array.isArray(j.note) ? j.note : []).map((x) => String(x).slice(0, 220)).slice(0, 6),
      fonti: [...(Array.isArray(j.fonti) ? j.fonti : []).filter((f) => f && /^https?:\/\//.test(f.u || "")).map((f) => ({ t: String(f.t || "fonte").slice(0, 80), u: f.u })), ...(meta.fonti || [])].slice(0, 8) };
    put("ass_comuni", C); squadraLog("comuni", `Scheda del Comune di ${nome} ${prima ? "aggiornata" : "preparata"}${meta.h24 ? " dall'ufficio H24" : ""}${C[k].web ? " (verificata sul web)" : " (senza verifica web: da ricontrollare)"}`);
  }
  async function cervelloComuni(nomeForza) {
    if (!haIA() || A.comIn) return false;
    const S = comuniDaSeguire(), C = get("ass_comuni", {});
    let nome = nomeForza;
    if (!nome) { const da = [...S.entries()].filter(([k]) => !C[k] || Date.now() - (C[k].d || 0) > 30 * 864e5).sort(([a], [b]) => ((C[a] || {}).d || 0) - ((C[b] || {}).d || 0))[0]; if (!da) return false; nome = da[1]; }
    A.comIn = kCom(nome); aggiorna();
    try {
      const dom = `Comune: ${nome} (Campania). Oggi è il ${oggi()}.`, opz = { senzaStoria: true, web: true, queryWeb: `Comune di ${nome} regolamento edilizio comunale vigente PUC PRG sportello unico edilizia oneri di urbanizzazione`, sistema: sisComuni() + lezioniCervello("comuni") };
      const r0 = await rispondi(dom, opz);
      const t = String(r0.testo || ""), j0 = (() => { try { return JSON.parse(t.slice(t.indexOf("{"), t.lastIndexOf("}") + 1)); } catch (e) { return null; } })();
      if (!j0) throw new Error("risposta in formato sbagliato");
      const { j, r, probl, tent } = await rifaiSeServe("comuni", r0, j0, dom, opz);
      applicaComune(nome, j, { web: (r.web || []).length > 0, mod: r.modello, fonti: (r.web || []).map((w) => ({ t: w.title || "fonte", u: w.uri })) });
      if (tent > 1) squadraLog("comuni", `🔁 Comune di ${nome}: rifatta dopo il controllo${probl.length ? " (da verificare: " + probl.join("; ") + ")" : ""}`, !!probl.length);
      return true;
    } catch (e) { squadraLog("comuni", `Scheda del Comune di ${nome} non riuscita: ${e.message}`, true); return false; }
    finally { A.comIn = null; aggiorna(); }
  }
  function istrComune(p) {
    const c = (get("ass_comuni", {}))[kCom((p.imm || {}).comune || "")]; if (!c) return "";
    const r = (k, nome) => (c[k] && c[k].t ? `- ${nome}: ${c[k].t}${c[k].u ? " (" + c[k].u + ")" : ""}` : "");
    return `\n\n=== SCHEDA DEL COMUNE DI ${c.nome.toUpperCase()} (cervello dei Comuni, ${c.web ? "verificata sul web" : "NON verificata"} il ${dIt(c.d)}) ===\n${[r("regolamento", "Regolamento edilizio"), r("piano", "Piano urbanistico"), r("sue", "Come si presenta"), r("oneri", "Oneri e diritti"), c.vincoli.length ? "- Vincoli frequenti: " + c.vincoli.join("; ") : "", c.note.length ? "- Da sapere: " + c.note.join("; ") : ""].filter(Boolean).join("\n")}\nUsala per le regole locali (distanze, altezze, parcheggi, moduli, oneri) e cita il regolamento comunale quando serve; se un dato decisivo manca, dillo.`;
  }

  // ---------- 🧭 CERVELLO DELLE FASI: ogni fase ha il suo responsabile e i suoi compiti (come le agenzie di permessi americane) ----------
  const FASE_RUOLI = {
    nuova: { chi: ["geometra", "architetto", "ingegnere"], cosa: ["Raccogliere dati e documenti del cliente", "Controllare lo stato legittimo dell'immobile", "Fissare il sopralluogo"] },
    corso: { chi: [], cosa: ["Controllare norme e regolamento del Comune", "Preparare elaborati e relazioni", "Completare la checklist dei requisiti"] },
    cliente: { chi: [], cosa: ["Mandare il sollecito con quello che manca", "Spiegare al cliente perché serve e le scadenze"] },
    inviata: { chi: ["geometra", "ingegnere", "architetto"], cosa: ["Controllare protocollo ed esito sullo sportello del Comune", "Rispondere alle richieste di integrazione", "Tenere d'occhio i termini (silenzio-assenso, 30/60 giorni)"] },
    chiusa: { chi: [], cosa: ["Fine lavori e agibilità (SCA)", "Aggiornamento del catasto se serve", "Passare il cliente al cervello «Dopo la pratica»"] },
  };
  function respFase(p) { const f = faseDi(p), team = [p.fig, ...(p.team || [])]; return ((p.resp || {})[f]) || ((FASE_RUOLI[f] || {}).chi || []).find((id) => team.includes(id)) || p.fig; }
  function istrFase(p) {
    const f = faseDi(p), R = FASE_RUOLI[f] || { cosa: [] }, nomeF = (FASI.find((x) => x[0] === f) || [, f])[1];
    return `\n\n=== FASE DELLA PRATICA (cervello delle fasi) ===\nFase attuale: ${nomeF}${p.faseD ? " dal " + dIt(p.faseD) : ""}. Responsabile di questa fase: ${nomeFig(respFase(p))}. Compiti della fase: ${R.cosa.join("; ")}.\nSe sei il responsabile, chiudi indicando il prossimo passo concreto di questa fase e chi lo fa.`;
  }

  // ---------- 📋 CERVELLO DELLE CHECKLIST: i requisiti della pratica, con norma e articolo accanto a ogni voce ----------
  const sisCkn = () => `Sei il cervello delle CHECKLIST di uno studio tecnico in provincia di Caserta. Per QUESTA pratica prepara la lista dei REQUISITI e dei passaggi obbligatori (titolo edilizio giusto, asseverazioni, distanze e altezze, vincoli e nulla osta, sismica, energia, sicurezza, catasto, oneri, scadenze), da 6 a 15 voci, nell'ordine in cui si affrontano.
Accanto a OGNI voce metti la norma e l'articolo esatti (nazionali, regionali della Campania o del regolamento comunale) e un link ufficiale (Normattiva, Gazzetta, Regione, Comune). VERIFICA CON LA RICERCA WEB che siano in vigore oggi. Niente voci senza norma: se una norma non la trovi, non mettere la voce.
Rispondi SOLO con un array JSON: [{"t":"cosa bisogna fare o verificare, in una frase","norma":"es. D.P.R. 380/2001","art":"es. art. 22, comma 1","link":"URL ufficiale","fase":"nuova|corso|inviata|chiusa"}]`;
  const ctxPratica = (p) => { const im = p.imm || {}, c = (get("ass_comuni", {}))[kCom(im.comune || "")]; return `${maschera(testoPratica(p), p.id).replace(/\s+/g, " ").slice(0, 1800)}${obiettivoDi(p) ? "\nObiettivo del cliente: " + maschera(obiettivoDi(p), p.id).slice(0, 300) : ""}${c && c.regolamento.t ? "\nRegolamento edilizio comunale: " + c.regolamento.t : ""}`; };
  function applicaCkn(pid, L, meta) {
    const q = pratica(pid); if (!q || !Array.isArray(L)) return false;
    const fatte = new Set(((q.ckn || {}).voci || []).filter((v) => v.ok).map((v) => nTit(v.t)));
    q.ckn = { d: meta.d || Date.now(), web: !!meta.web, mod: meta.mod || "", h24: !!meta.h24, voci: L.filter((v) => v && v.t && v.norma).slice(0, 15).map((v) => ({ t: String(v.t).slice(0, 220), norma: String(v.norma).slice(0, 80), art: String(v.art || "").slice(0, 60), link: /^https?:\/\//.test(v.link || "") ? v.link : "", fase: FASE_RUOLI[v.fase] ? v.fase : "corso", ok: fatte.has(nTit(v.t)) || undefined })), fonti: (meta.fonti || []).slice(0, 6) };
    salvaLista(); squadraLog("checklist", `Checklist con le norme ${q.ckn.voci.length ? "pronta" : "vuota"} per «${titoloAnon(q)}» (${q.ckn.voci.length} voci${q.ckn.web ? ", verificate sul web" : ", senza verifica web"}${meta.h24 ? ", dall'ufficio H24" : ""})`);
    return true;
  }
  async function cervelloChecklist(pid, manuale) {
    const p = pratica(pid); if (!p || p.corso || !haIA() || (A.cknIn = A.cknIn || {})[pid]) return false;
    A.cknIn[pid] = true; aggiorna();
    try {
      const im = p.imm || {};
      const dom = `PRATICA: ${ctxPratica(p)}${im.comune ? "\nComune: " + im.comune + " (Campania)" : ""}${im.categoria ? "\nCategoria catastale: " + im.categoria : ""}\nOggi è il ${oggi()}.`, opz = { senzaStoria: true, web: true,
        queryWeb: `${maschera(p.titolo, pid).replace(/\{\{[^}]+\}\}/g, "")} requisiti documenti norme DPR 380/2001 ${im.comune || "Campania"}`, sistema: sisCkn() + lezioniCervello("ckn") };
      const r0 = await rispondi(dom, opz);
      const t = String(r0.testo || ""); let L0 = []; try { L0 = JSON.parse(t.slice(t.indexOf("["), t.lastIndexOf("]") + 1)); } catch (e) { throw new Error("risposta in formato sbagliato"); }
      const { j: L, r, probl, tent } = await rifaiSeServe("ckn", r0, L0, dom, opz);
      const fatto = applicaCkn(pid, L, { web: (r.web || []).length > 0, mod: r.modello, fonti: (r.web || []).map((w) => ({ t: w.title, u: w.uri })) });
      if (tent > 1) squadraLog("checklist", `🔁 Checklist di «${titoloAnon(p)}» rifatta dopo il controllo${probl.length ? " (da verificare: " + probl.join("; ") + ")" : ""}`, !!probl.length);
      return fatto;
    } catch (e) { if (manuale) A.cknErr = e.message === "CHIAVE" ? "Serve una chiave IA (tocca 🔑)." : "Non sono riuscito adesso: riprova tra poco."; squadraLog("checklist", "Checklist non riuscita: " + e.message, true); return false; }
    finally { delete A.cknIn[pid]; aggiorna(); }
  }

  // ---------- 🧭 CERVELLO STRATEGA: per ogni pratica, da A a B, le strade possibili confrontate (più veloce, più economica,
  // che rende o fa risparmiare di più) con gli abbinamenti di bonus, agevolazioni e procedure, e una raccomandazione. Verificato sul web.
  const sisStrat = () => `Sei lo STRATEGA di uno studio tecnico multidisciplinare in provincia di Caserta: furbo, intraprendente, aggiornatissimo, «scaltro come una volpe». L'obiettivo dello studio è aiutare il cliente nel modo migliore e portare a casa il risultato.
Per QUESTA pratica capisci da dove parte il cliente (A) e dove vuole arrivare (B). Poi trova da 2 a 3 STRADE davvero diverse per arrivarci e CONFRONTALE: la più veloce, la più economica, quella che rende o fa risparmiare di più (o la più sicura). Cerca gli ABBINAMENTI furbi: bonus e detrazioni cumulabili, contributi, procedure semplificate, interventi da fare insieme per spendere meno o recuperare di più, tempi giusti per presentare.
VERIFICA CON LA RICERCA WEB su fonti ufficiali (Normattiva, Gazzetta, Agenzia delle Entrate, ENEA, GSE, Regione Campania, Comune) che tutto sia in vigore oggi. Niente invenzioni: se una cosa non è confermata non metterla. I costi sono stime: dillo.
Rispondi SOLO con un oggetto JSON:
{"da":"situazione di partenza in una frase","a":"obiettivo del cliente in una frase","strade":[{"nome":"nome breve","tipo":"veloce|economica|rende|sicura","passi":["passo 1","passo 2"],"tempi":"stima","costi":"stima per il cliente","resa":"risparmio, guadagno o valore ottenuto","rischi":"cosa può andare storto","bonus":["bonus o agevolazioni abbinati"],"norme":["norma e articolo"]}],"consiglio":"quale strada conviene e perché, in 2 frasi","subito":"la prima cosa da fare domani","serve":"dati da chiedere al cliente per decidere, o vuoto","fonti":[{"t":"titolo","u":"link ufficiale"}]}`;
  function applicaStrat(pid, j, meta) {
    const q = pratica(pid); if (!q || !j || !Array.isArray(j.strade)) return false;
    const T = { veloce: "⚡", economica: "💶", rende: "📈", sicura: "🛡️" }, cl = (x, n) => String(x || "").slice(0, n), arr = (x, n) => (Array.isArray(x) ? x : []).map((y) => cl(y, 200)).slice(0, n);
    q.strat = { d: meta.d || Date.now(), web: !!meta.web, mod: meta.mod || "", h24: !!meta.h24, ctrl: meta.ctrl || null, da: cl(j.da, 240), a: cl(j.a, 240), consiglio: cl(j.consiglio, 500), subito: cl(j.subito, 240), serve: cl(j.serve, 240),
      strade: j.strade.slice(0, 3).map((x) => ({ nome: cl(x.nome, 80), tipo: T[x.tipo] ? x.tipo : "sicura", passi: arr(x.passi, 8), tempi: cl(x.tempi, 120), costi: cl(x.costi, 160), resa: cl(x.resa, 200), rischi: cl(x.rischi, 200), bonus: arr(x.bonus, 5), norme: arr(x.norme, 5) })),
      fonti: [...(Array.isArray(j.fonti) ? j.fonti : []).filter((f) => f && /^https?:\/\//.test(f.u || "")).map((f) => ({ t: cl(f.t || "fonte", 80), u: f.u })), ...(meta.fonti || [])].slice(0, 8) };
    if (!q.obiettivo && q.strat.a.length > 10) q.obiettivo = { t: q.strat.a, da: "stratega", d: Date.now() };
    q.nuoviAvvisi = (q.nuoviAvvisi || 0) + 1; salvaLista();
    squadraLog("stratega", `${q.strat.strade.length} strade confrontate per «${titoloAnon(q)}»${meta.h24 ? " dall'ufficio H24" : ""}${meta.ctrl && meta.ctrl.esito === "dubbio" ? " (il doppio controllo ha dei dubbi)" : ""}`);
    return true;
  }
  async function cervelloStratega(pid, manuale) {
    const p = pratica(pid); if (!p || p.corso || !haIA() || (A.strIn = A.strIn || {})[pid]) return false;
    A.strIn[pid] = true; aggiorna();
    try {
      const im = p.imm || {}, vt = ((p.vant || {}).voci || []).slice(0, 6).map((v) => v.tit).join("; ");
      const dom = `PRATICA (segue: ${nomeFig(p.fig)}${(p.team || []).length ? ", squadra: " + p.team.map(nomeFig).join(", ") : ""}): ${ctxPratica(p)}${im.comune ? "\nComune: " + im.comune + " (Campania)" : ""}${im.categoria ? "\nCategoria catastale: " + im.categoria : ""}${vt ? "\nVantaggi già trovati per questo cliente: " + vt : ""}\nOggi è il ${oggi()}.`, opz = { senzaStoria: true, web: true,
        queryWeb: `${maschera(p.titolo, pid).replace(/\{\{[^}]+\}\}/g, "")} bonus agevolazioni procedura più veloce ${new Date().getFullYear()} ${im.comune || "Campania"}`, sistema: sisStrat() + lezioniCervello("strat") };
      const r0 = await rispondi(dom, opz);
      const t = String(r0.testo || ""); let j0 = null; try { j0 = JSON.parse(t.slice(t.indexOf("{"), t.lastIndexOf("}") + 1)); } catch (e) { throw new Error("risposta in formato sbagliato"); }
      const { j, r, probl, tent } = await rifaiSeServe("strat", r0, j0, dom, opz);
      let ctrl = null;
      if (get("ass_doppio", true) && (j.strade || []).length) { try { const c = await doppioControllo(`Consiglio: ${j.consiglio}\n${j.strade.map((x, i) => `S${i + 1} ${x.nome}: ${(x.passi || []).join("; ")} — norme: ${(x.norme || []).join(", ")} — bonus: ${(x.bonus || []).join(", ")}`).join("\n")}`, { evita: r.modello, max: 6, queryWeb: String(j.consiglio || "").slice(0, 150) }); ctrl = { esito: c.esito, punti: c.punti, mod: c.mod, web: c.web, d: c.d }; } catch (e) { if (e.message === "ANNULLATO") throw e; } }
      if (probl.length && !(ctrl && ctrl.esito === "dubbio")) ctrl = { esito: "dubbio", punti: probl.slice(0, 4), mod: "controllo dello studio", web: (r.web || []).length > 0, d: Date.now() };
      if (tent > 1) squadraLog("stratega", `🔁 Strategia di «${titoloAnon(p)}» rifatta dopo il controllo${probl.length ? " (da verificare: " + probl.join("; ") + ")" : ""}`, !!probl.length);
      return applicaStrat(pid, j, { web: (r.web || []).length > 0, mod: r.modello, ctrl, fonti: (r.web || []).map((w) => ({ t: w.title, u: w.uri })) });
    } catch (e) { if (manuale) A.strErr = e.message === "CHIAVE" ? "Serve una chiave IA (tocca 🔑)." : "Non sono riuscito adesso: riprova tra poco."; squadraLog("stratega", "Strategia non riuscita: " + e.message, true); return false; }
    finally { delete A.strIn[pid]; aggiorna(); }
  }
  function istrStrat(p) {
    const k = p.strat; if (!k || !(k.strade || []).length) return "";
    return maschera(`\n\n=== STRATEGIA DELLO STUDIO (cervello stratega, ${dIt(k.d)}${k.ctrl && k.ctrl.esito === "dubbio" ? ", il doppio controllo ha dei dubbi: ricontrolla" : ""}) ===\nDa: ${k.da}\nA: ${k.a}\n${k.strade.map((x, i) => `Strada ${i + 1} «${x.nome}» (${x.tipo}): ${x.passi.join(" → ")}. Tempi ${x.tempi}; costi ${x.costi}; resa ${x.resa}; rischi ${x.rischi}${x.bonus.length ? "; bonus " + x.bonus.join(", ") : ""}${x.norme.length ? "; norme " + x.norme.join(", ") : ""}`).join("\n")}\nConsiglio: ${k.consiglio}\nTienine conto: se una novità o un dato nuovo cambia la strada migliore, dillo subito.`, p.id);
  }
  function bloccoStrat(p) {
    const k = p.strat, inC = (A.strIn || {})[p.id], T = { veloce: "⚡", economica: "💶", rende: "📈", sicura: "🛡️" };
    if (!k) return `<details class="ass-fsez"><summary>🧭 Strategia: le strade possibili</summary><p class="ass-nota">Lo stratega trova 2-3 strade per arrivare al risultato (la più veloce, la più economica, quella che rende di più), con gli abbinamenti di bonus e agevolazioni, verificate sul web. Lo fa da solo, anche di notte con l'ufficio H24.</p><button class="mini ass-si" data-ass-strat="${p.id}"${inC ? " disabled" : ""}>${inC ? "⏳ Sto studiando…" : "🧭 Studia le strade adesso"}</button>${A.strErr ? `<small class="ass-nota">⚠️ ${esc(A.strErr)}</small>` : ""}</details>`;
    return `<details class="ass-fsez" open><summary>🧭 Strategia: ${k.strade.length} strade <small>${dIt(k.d)}</small>${k.ctrl && k.ctrl.esito === "dubbio" ? " ⚠️" : ""}</summary>${k.da || k.a ? `<p class="ass-nota"><b>Da:</b> ${esc(k.da)}<br><b>A:</b> ${esc(k.a)}</p>` : ""}${k.strade.map((x) => `<div class="ass-cvoce"><b>${T[x.tipo] || "•"} ${esc(x.nome)}</b><p>${x.passi.map((y, i) => `${i + 1}. ${esc(y)}`).join("<br>")}</p><small>⏱ ${esc(x.tempi || "-")} · 💶 ${esc(x.costi || "-")} · 📈 ${esc(x.resa || "-")}</small>${x.bonus.length ? `<small>🎁 ${x.bonus.map(esc).join(", ")}</small>` : ""}${x.norme.length ? `<small>⚖️ ${x.norme.map(esc).join(", ")}</small>` : ""}${x.rischi ? `<small>⚠️ ${esc(x.rischi)}</small>` : ""}</div>`).join("")}${k.consiglio ? `<p><b>💡 Consiglio:</b> ${esc(k.consiglio)}</p>` : ""}${k.subito ? `<p><b>👉 Domani:</b> ${esc(k.subito)}</p>` : ""}${k.serve ? `<p class="ass-nota">❓ Da chiedere al cliente: ${esc(k.serve)}</p>` : ""}${k.ctrl && k.ctrl.esito === "dubbio" ? `<p class="ass-nota">⚠️ Il doppio controllo ha dei dubbi: ${(k.ctrl.punti || []).map(esc).join(" · ")}</p>` : ""}<small class="ass-nota">${k.h24 ? "Preparata dall'ufficio H24" : "Preparata"} il ${dIt(k.d)}${k.web ? ", verificata sul web" : ", senza verifica web: ricontrolla"}${(k.fonti || []).length ? " · " + k.fonti.slice(0, 4).map((f) => `<a href="${esc(f.u)}" target="_blank" rel="noopener">${esc(f.t)}</a>`).join(", ") : ""}. I costi sono stime.</small><button class="mini" data-ass-strat="${p.id}"${inC ? " disabled" : ""}>${inC ? "⏳ Sto studiando…" : "🔄 Ristudia"}</button></details>`;
  }
  function istrCkn(p) {
    const k = p.ckn; if (!k || !(k.voci || []).length) return "";
    return maschera(`\n\n=== CHECKLIST DEI REQUISITI (cervello delle checklist, ${dIt(k.d)}${k.vecchia ? ", DA RIFARE: " + k.vecchia : ""}) ===\n${k.voci.map((v) => `- [${v.ok ? "fatto" : "da fare"}] ${v.t} — ${v.norma}${v.art ? ", " + v.art : ""}`).join("\n")}`, p.id);
  }
  function bloccoCkn(p) {
    const k = p.ckn, inC = (A.cknIn || {})[p.id];
    if (!k) return `<details class="ass-fsez"><summary>⚖️ Requisiti con la norma</summary><p class="ass-nota">Il cervello delle checklist prepara la lista dei requisiti di questa pratica con la norma e l'articolo accanto a ogni voce, verificati sul web.</p><button class="mini ass-si" data-ass-ckn="${p.id}"${inC ? " disabled" : ""}>${inC ? "⏳ Sto preparando…" : "📋 Prepara la checklist (1 richiesta)"}</button>${A.cknErr ? `<small class="ass-nota">⚠️ ${esc(A.cknErr)}</small>` : ""}</details>`;
    const fatte = k.voci.filter((v) => v.ok).length;
    return `<details class="ass-fsez"${k.vecchia ? " open" : ""}><summary>⚖️ Requisiti con la norma <small>${fatte}/${k.voci.length}</small>${k.vecchia ? " ⚠️" : ""}</summary>${k.vecchia ? `<p class="ass-nota">⚠️ Da rifare: ${esc(k.vecchia)}.</p>` : ""}${k.voci.map((v, i) => `<button class="ass-chk ass-chk-${v.ok ? "ok" : "manca"}" data-ass-cknv="${p.id}|${i}">${v.ok ? "✅" : "❌"} <span>${esc(v.t)}<small>${esc(v.norma)}${v.art ? ", " + esc(v.art) : ""}${v.link ? ` · <a href="${esc(v.link)}" target="_blank" rel="noopener">testo</a>` : ""}</small></span></button>`).join("")}<small class="ass-nota">Preparata il ${dIt(k.d)}${k.web ? ", verificata sul web" : ", senza verifica web: ricontrolla"}. Si rifà da sola quando una di queste norme cambia.</small><button class="mini" data-ass-ckn="${p.id}"${inC ? " disabled" : ""}>${inC ? "⏳ Sto rifacendo…" : "🔄 Rifai"}</button></details>`;
  }

  // ---------- 🎯 OBIETTIVO DEL CLIENTE (v209, idea dal post di F. Rieseberg sull'«altitudine»): il risultato che il cliente vuole,
  // non il modulo. Lo scrive il titolare, oppure i tecnici (riga «OBIETTIVO: …») o lo stratega appena lo capiscono; tutti lavorano per quello.
  function estraiObiettivo(t, p, chi) {
    let ob = ""; t = String(t || "").replace(/^[ \t]*OBIETTIVO:[ \t]*(.+)$/gim, (x, y) => { ob = ob || y.replace(/\*\*/g, "").trim(); return ""; }).replace(/\n{3,}/g, "\n\n").trim();
    if (p && ob.length > 10 && !p.obiettivo) { p.obiettivo = { t: ob.slice(0, 300), da: "tecnico", fig: chi, d: Date.now() }; salvaLista(); }
    return t;
  }
  const obiettivoDi = (p) => (p && p.obiettivo && p.obiettivo.t) || "";
  function istrObiettivoPratica(p) {
    const fatti = window.Fatti ? maschera(window.Fatti.istruzione(p.id)) : ""; // 🕰️ v238 fatti con stato: attuali, superati, da verificare
    const o = obiettivoDi(p); if (!o) return fatti;
    return fatti + maschera(`\n\n=== OBIETTIVO DEL CLIENTE (il risultato da raggiungere, non il modulo${p.obiettivo.da === "titolare" ? "; scritto dal titolare" : ""}) ===\n${o}\nOgni risposta deve avvicinare questo risultato: di' sempre qual è il passo dopo e cosa potrebbe bloccarlo.`, p.id);
  }
  function bloccoObiettivo(p) {
    const o = p.obiettivo;
    if (A.obpEdit === p.id) return `<div class="ass-fsez ass-obp"><b>🎯 Obiettivo del cliente</b><textarea id="ass-obp-t" rows="3" placeholder="es. Far partire i lavori del bagno entro marzo, spendendo meno di 15.000 euro e recuperando metà con il bonus casa">${esc(o ? compila(o.t, p.id) : "")}</textarea><div class="ass-vbtn"><button class="mini ass-si" data-ass-obpsalva="${p.id}">Salva</button><button class="mini" data-ass-obpannulla>Annulla</button></div></div>`;
    return `<div class="ass-fsez ass-obp"><b>🎯 Obiettivo del cliente</b><div class="hm-es"><button class="chip" data-pronto-ascolta="${p.id}">🔊 Ascolta il punto</button><button class="chip" data-pronto-zitto>⏹ Ferma</button></div>${o ? `<p>${esc(compila(o.t, p.id))}</p><small class="ass-nota">${o.da === "titolare" ? "Scritto da te" : o.da === "stratega" ? "Capito dallo stratega" : "Capito da " + esc(nomeFig(o.fig))} il ${dIt(o.d)}. Tutti i tecnici lavorano per questo risultato.</small>` : `<p class="ass-nota">Il risultato che il cliente vuole davvero, non il modulo (es. «lavori finiti entro marzo, spendendo poco e senza rischi»). I tecnici lo scrivono da soli appena lo capiscono, oppure scrivilo tu.</p>`}<button class="mini" data-ass-obp="${p.id}">✏️ ${o ? "Cambia" : "Scrivilo"}</button></div>`;
  }

  // ---------- 🧑‍⚖️ PROVA DEL FUNZIONARIO (v209, idea dal post di F. Rieseberg: «non far giudicare il modello da se stesso», serve un giudice
  // esterno e una squadra con un «red team» che FA il lavoro, non lo recita). Prima che la pratica parta, il funzionario più severo
  // dell'ente fa l'istruttoria vera e cerca ogni motivo per bocciarla o chiedere integrazioni, con il rimedio. Automatico: quando la pratica
  // cambia, quando si prepara un documento, quando passa a «In corso» o «Inviata»; anche ad app chiusa con l'ufficio H24. Sempre col web.
  const sisFunz = () => `Sei il FUNZIONARIO ISTRUTTORE più severo dell'ente che riceverà questa pratica (Sportello unico per l'edilizia del Comune, Genio civile, Soprintendenza, Agenzia delle Entrate-Territorio, ASL, Vigili del fuoco, ENEA, GSE: scegli tu quello giusto). Lavori in Campania, provincia di Caserta.
Il tuo lavoro è trovare OGNI motivo per bocciare la pratica, sospenderla o chiedere integrazioni PRIMA che venga presentata: documenti o elaborati che mancano, asseverazioni e firme, titolo edilizio sbagliato, stato legittimo dell'immobile, conformità urbanistica e catastale, vincoli (paesaggistico, sismico, idrogeologico, beni culturali), distanze e altezze, oneri e diritti di segreteria, norme superate, sentenze del TAR e del Consiglio di Stato contrarie, termini e scadenze.
Non recitare una parte: FAI l'istruttoria come la fa un funzionario vero, voce per voce, sui dati della pratica. VERIFICA CON LA RICERCA WEB su fonti ufficiali che le norme che usi siano in vigore oggi. Non inventare problemi: se una cosa è a posto non segnalarla; se un dato decisivo manca, il rischio è che il funzionario lo chieda, e lo scrivi.
Rispondi SOLO con un oggetto JSON:
{"ente":"chi istruisce la pratica","esito":"passa|integrazioni|bocciata","giudizio":"in una frase, come lo scriverebbe il funzionario","rischi":[{"t":"cosa non va o cosa chiederebbe","grav":"alta|media|bassa","norma":"norma e articolo","rimedio":"cosa fare PRIMA di presentare per evitarlo"}],"fonti":[{"t":"titolo","u":"link ufficiale"}]}`;
  // documenti della pratica SENZA nomi: categorie dei caricati, titoli dei preparati, voci che mancano
  function elencoDoc(p) {
    const D = A.docs[p.id] ? A.docs[p.id].filter((d) => !d.escluso).map((d) => catDa(d)) : (p.docCat || []);
    if (A.docs[p.id]) p.docCat = D.slice(0, 40);
    const cont = {}; D.forEach((c) => { cont[c] = (cont[c] || 0) + 1; });
    const prep = prodotti(p.id).map((x) => maschera(String(titoloDoc(x.m) || "").replace(/^\S+\s/, ""), p.id) + (x.m.st ? " (" + x.m.st + ")" : "")).slice(-10);
    const manca = checklistDoc(p).filter((c) => c.st === "manca").map((c) => c.t).slice(0, 12);
    return [`caricati: ${Object.keys(cont).length ? Object.entries(cont).map(([c, n]) => `${c} (${n})`).join(", ") : "nessuno"}`, `preparati dallo studio: ${prep.length ? prep.join("; ") : "nessuno"}`, manca.length ? `ancora da avere: ${manca.join("; ")}` : ""].filter(Boolean).join("\n");
  }
  function domandaFunz(p) {
    const im = p.imm || {}, nomeF = (FASI.find((x) => x[0] === faseDi(p)) || [, faseDi(p)])[1], ck = ((p.ckn || {}).voci || []);
    return `PRATICA (fase: ${nomeF}; segue: ${nomeFig(p.fig)}): ${ctxPratica(p)}${im.comune ? "\nComune: " + im.comune + " (Campania)" : ""}${im.categoria ? "\nCategoria catastale: " + im.categoria : ""}\nDOCUMENTI:\n${elencoDoc(p)}${ck.length ? "\nREQUISITI GIÀ SEGNATI: " + ck.map((v) => `[${v.ok ? "fatto" : "da fare"}] ${v.t} (${v.norma})`).join("; ").slice(0, 1500) : ""}${p.strat && p.strat.consiglio ? "\nSTRADA SCELTA: " + maschera(p.strat.consiglio, p.id) : ""}\nOggi è il ${oggi()}.`;
  }
  const funzServe = (p) => !!p && p.stato === "aperta" && !p.corso && !!(msgsDi(p.id).length || (p.fatti || []).length) &&
    (!p.funz || (p.funzPresto && Date.now() - p.funz.d > 36e5) || ((p.agg || 0) > (p.funz.agg || 0) + 6e4 && Date.now() - p.funz.d > 864e5) || Date.now() - p.funz.d > 7 * 864e5);
  function applicaFunz(pid, j, meta) {
    const q = pratica(pid); if (!q || !j || !Array.isArray(j.rischi)) return false;
    const cl = (x, n) => String(x || "").replace(/\*\*/g, "").slice(0, n), G = { alta: 1, media: 1, bassa: 1 };
    const sistemati = new Set(((q.funz || {}).rischi || []).filter((r) => r.ok).map((r) => nTit(r.t)));
    const rischi = j.rischi.filter((r) => r && r.t).slice(0, 10).map((r) => ({ t: cl(r.t, 240), grav: G[r.grav] ? r.grav : "media", norma: cl(r.norma, 100), rimedio: cl(r.rimedio, 260), ok: sistemati.has(nTit(r.t)) || undefined }));
    const alti = rischi.filter((r) => r.grav === "alta" && !r.ok);
    q.funz = { d: meta.d || Date.now(), agg: q.agg || 0, web: !!meta.web, mod: meta.mod || "", h24: !!meta.h24, ente: cl(j.ente, 80), giudizio: cl(j.giudizio, 300),
      esito: ["passa", "integrazioni", "bocciata"].includes(j.esito) ? j.esito : alti.length ? "integrazioni" : "passa", rischi,
      fonti: [...(Array.isArray(j.fonti) ? j.fonti : []).filter((f) => f && /^https?:\/\//.test(f.u || "")).map((f) => ({ t: cl(f.t || "fonte", 80), u: f.u })), ...(meta.fonti || [])].slice(0, 6) };
    delete q.funzPresto; if (q.funz.esito !== "passa") q.nuoviAvvisi = (q.nuoviAvvisi || 0) + 1; salvaLista();
    squadraLog("funzionario", `Prova del funzionario su «${titoloAnon(q)}»: ${q.funz.esito === "passa" ? "passa" : q.funz.esito === "bocciata" ? "la boccerebbe" : "chiederebbe integrazioni"} (${alti.length} rischi alti${q.funz.web ? ", verificata sul web" : ""}${meta.h24 ? ", dall'ufficio H24" : ""})`);
    // il telefono suona solo se c'è da sistemare qualcosa di serio; l'ufficio H24 manda già la sua notifica
    if (!meta.h24 && alti.length && get("ass_avvisi", "si") === "si") notificaLivello(q.prio === 1 || q.funz.esito === "bocciata" ? "urgente" : "attenzione", "funzionario", titoloAnon(q), [q.funz.giudizio ? maschera(q.funz.giudizio, q.id) : "", ...alti.slice(0, 3).map((r) => "• " + maschera(r.t, q.id)), "👉 Apri la pratica: per ogni rischio c'è il rimedio."], { pid: q.id, fonte: "Il funzionario dello studio" + (q.funz.ente ? " (" + q.funz.ente + ")" : "") });
    return true;
  }
  async function cervelloFunzionario(pid, manuale) {
    const p = pratica(pid); if (!p || p.corso || !haIA() || (A.fzIn = A.fzIn || {})[pid]) return false;
    A.fzIn[pid] = true; aggiorna();
    try {
      const r = await rispondi(domandaFunz(p), { senzaStoria: true, web: true, sistema: sisFunz(),
        queryWeb: `${maschera(p.titolo, pid).replace(/\{\{[^}]+\}\}/g, "")} istruttoria documenti richiesti integrazioni ${(p.imm || {}).comune || "Campania"}` });
      const j = jsonDa(r.testo); if (!j) throw new Error("risposta in formato sbagliato");
      return applicaFunz(pid, j, { web: (r.web || []).length > 0, mod: r.modello, fonti: (r.web || []).map((w) => ({ t: w.title, u: w.uri })) });
    } catch (e) { if (e.message === "ANNULLATO") throw e; if (manuale) A.fzErr = e.message === "CHIAVE" ? "Serve una chiave IA (tocca 🔑)." : "Non sono riuscito adesso: riprova tra poco."; squadraLog("funzionario", "Prova del funzionario non riuscita: " + e.message, true); return false; }
    finally { delete A.fzIn[pid]; aggiorna(); }
  }
  // come una persona vera: appena la pratica è pronta per un passo importante, il funzionario la ripassa da solo
  function funzionarioPresto(p) {
    if (!p || p.stato !== "aperta" || p.corso) return; p.funzPresto = true; salvaLista();
    if (h24Attivo()) { h24Sync().catch(() => {}); return; } // ci pensa l'ufficio H24 al prossimo giro (entro un'ora)
    clearTimeout(A.fzTimer); A.fzTimer = setTimeout(() => quandoLibero(() => { if (funzServe(p)) cervelloFunzionario(p.id, false).catch(() => {}); }), 20000);
  }
  function istrFunz(p) {
    const k = p.funz; if (!k || !(k.rischi || []).length) return "";
    const aperti = k.rischi.filter((r) => !r.ok); if (!aperti.length) return "";
    return maschera(`\n\n=== PROVA DEL FUNZIONARIO (${dIt(k.d)}${k.ente ? ", " + k.ente : ""}: ${k.esito === "passa" ? "passerebbe" : k.esito === "bocciata" ? "la boccerebbe" : "chiederebbe integrazioni"}) ===\n${aperti.map((r) => `- [${r.grav}] ${r.t}${r.norma ? " (" + r.norma + ")" : ""} → rimedio: ${r.rimedio}`).join("\n")}\nAiuta il titolare a sistemare questi rischi PRIMA di presentare la pratica; quando ne risolvi uno, dillo.`, p.id);
  }
  function bloccoFunz(p) {
    const k = p.funz, inC = (A.fzIn || {})[p.id];
    const btn = `<button class="mini${k ? "" : " ass-si"}" data-ass-funz="${p.id}"${inC ? " disabled" : ""}>${inC ? "⏳ Sta facendo l'istruttoria…" : k ? "🔄 Rifai la prova adesso" : "🧑‍⚖️ Fai la prova adesso"}</button>${A.fzErr ? `<small class="ass-nota">⚠️ ${esc(A.fzErr)}</small>` : ""}`;
    if (!k) return `<details class="ass-fsez"><summary>🧑‍⚖️ Prova del funzionario</summary><p class="ass-nota">Prima che la pratica parta, il funzionario più severo dell'ente fa l'istruttoria e cerca ogni motivo per bocciarla o chiedere integrazioni, con il rimedio per ognuno. Lo fa da solo, come una persona vera: quando la pratica cambia, quando prepari un documento e prima dell'invio, anche di notte con l'ufficio H24.</p>${btn}</details>`;
    const E = { passa: "🟢 passa", integrazioni: "🟠 chiederebbe integrazioni", bocciata: "🔴 la boccerebbe" }, aperti = k.rischi.filter((r) => !r.ok);
    return `<details class="ass-fsez"${k.esito !== "passa" && aperti.length ? " open" : ""}><summary>🧑‍⚖️ Prova del funzionario: ${E[k.esito] || k.esito} <small>${aperti.length} da sistemare · ${dIt(k.d)}</small></summary>${k.ente || k.giudizio ? `<p class="ass-nota">${k.ente ? `<b>${esc(k.ente)}:</b> ` : ""}${esc(compila(k.giudizio, p.id))}</p>` : ""}${k.rischi.map((r, i) => `<button class="ass-chk ass-fzr ass-chk-${r.ok ? "ok" : "manca"}" data-ass-funzr="${p.id}|${i}">${r.ok ? "✅" : `<b class="ass-fzg ass-fzg-${r.grav}">${{ alta: "grave", media: "media", bassa: "lieve" }[r.grav]}</b>`} <span>${esc(compila(r.t, p.id))}<small>${r.norma ? esc(r.norma) + " · " : ""}rimedio: ${esc(compila(r.rimedio || "-", p.id))}</small></span></button>`).join("")}<small class="ass-nota">${k.web ? "✅ verificata sul web" : "⚠️ senza verifica web"}${k.h24 ? " · dall'ufficio H24" : ""}${k.mod ? " · " + esc(k.mod) : ""}. Tocca un rischio quando l'hai sistemato.${(k.fonti || []).length ? " Fonti: " + k.fonti.slice(0, 4).map((f) => `<a href="${esc(f.u)}" target="_blank" rel="noopener">${esc(f.t)}</a>`).join(" · ") : ""}</small>${btn}</details>`;
  }

  // ---------- 🔍 SECONDO PARERE IN CHAT (v209): le risposte con norme, importi o scadenze (e i documenti) le ricontrolla da sola
  // un'IA DIVERSA da quella che le ha scritte. Niente messaggi in più (regola v206): sotto la risposta compare solo il bollino.
  const PARERE_RX = /\bart(?:t)?\.\s*\d|articol|d\.\s?p\.\s?r|d\.\s?lgs|\blegge\b|\bl\.\s?r?\.?\s?\d+\/\d{4}|decreto|\bcomma\b|€|\beuro\b|scadenz|entro il|detrazion|\bbonus\b|sanzion|\bTAR\b|consiglio di stato/i;
  const serveParere = (m, opz, docAz) => !!m && m.r === "a" && get("ass_parere", true) && !opz.intervento && !opz.scaletta && !opz.revisione && !opz.quadro && String(m.t || "").length > 300 && (docAz || PARERE_RX.test(m.t));

  // ---------- 🏆 TRAGUARDI MISURATI (v209, dal post di Rieseberg: obiettivi precisi e difficili rendono più di «fai del tuo meglio»).
  // Si contano da soli dai dati dell'app; il titolare sceglie il traguardo. I tecnici li leggono nelle istruzioni.
  const TRAG = [
    ["funz", "🧑‍⚖️", "Pratiche in corso che passano la prova del funzionario", "%", 100, true],
    ["parere", "🔍", "Risposte confermate dal secondo parere (ultimi 30 giorni)", "%", 90, true],
    ["giorni", "⏱", "Giorni dall'apertura all'invio (media)", " giorni", 20, false],
    ["ferme", "🕒", "Pratiche ferme da più di 10 giorni", "", 0, false],
  ];
  const traguardi = () => Object.assign({}, ...TRAG.map(([k, , , , d]) => ({ [k]: d })), get("ass_traguardi", {}));
  function misureTraguardi() {
    if (A.trCache && Date.now() - A.trCache.t < 10 * 6e4) return A.trCache.v;
    const AP = PR.filter((p) => p.stato === "aperta" && !p.corso), F = AP.filter((p) => p.funz), da = Date.now() - 30 * 864e5;
    let ok = 0, tot = 0; PR.forEach((p) => msgsDi(p.id).forEach((m) => { const c = m.ctrl; if (c && (c.d || m.d || 0) > da && (c.esito === "ok" || c.esito === "dubbio")) { tot++; if (c.esito === "ok") ok++; } }));
    const I = PR.filter((p) => p.inviataD && (p.creata || p.d) && p.inviataD > (p.creata || p.d) && Date.now() - p.inviataD < 180 * 864e5);
    const v = { funz: F.length ? Math.round(F.filter((p) => p.funz.esito !== "bocciata" && !p.funz.rischi.some((r) => r.grav === "alta" && !r.ok)).length / F.length * 100) : null,
      parere: tot ? Math.round(ok / tot * 100) : null, giorni: I.length ? Math.round(I.reduce((s, p) => s + (p.inviataD - (p.creata || p.d)) / 864e5, 0) / I.length) : null,
      ferme: AP.length ? AP.filter((p) => p.agg && Date.now() - p.agg > 10 * 864e5).length : null, n: { funz: F.length, parere: tot, giorni: I.length, ferme: AP.length } };
    A.trCache = { t: Date.now(), v }; return v;
  }
  function semaforoTrag(v, t, alto) { if (v == null) return "⚪"; if (alto ? v >= t : v <= t) return "🟢"; return (alto ? v >= t - 15 : v <= Math.max(t * 1.5, t + 1)) ? "🟠" : "🔴"; }
  function istrTraguardi() {
    const M = misureTraguardi(), T = traguardi();
    const r = TRAG.filter(([k]) => M[k] != null).map(([k, , nome, u, , alto]) => `- ${nome}: oggi ${M[k]}${u}, traguardo ${alto ? "almeno" : "al massimo"} ${T[k]}${u}`);
    return r.length ? `\n\nTRAGUARDI MISURATI DELLO STUDIO (precisi e difficili, scelti dal titolare: lavora per raggiungerli)\n${r.join("\n")}\n` : "";
  }
  function pannelloTraguardi() {
    const M = misureTraguardi(), T = traguardi();
    return `<div class="ass-docs ass-trag"><b>🏆 Traguardi dello studio</b><p class="ass-nota">Obiettivi precisi e difficili, che si contano da soli. Rendono più di un generico «facciamo del nostro meglio»: i tecnici li leggono e lavorano per raggiungerli. Cambia il numero del traguardo quando vuoi.</p>${TRAG.map(([k, ic, nome, u, , alto]) => `<div class="ass-comp"><span><b>${semaforoTrag(M[k], T[k], alto)} ${ic} ${nome}</b><small>${M[k] == null ? "ancora nessun dato" : `oggi <b>${M[k]}${u}</b>`}${M.n[k] ? ` · su ${M.n[k]}` : ""}</small></span><label class="ass-trag-t"><small>${alto ? "almeno" : "al massimo"}</small><input type="number" min="0" max="${u === "%" ? 100 : 999}" inputmode="numeric" value="${esc(String(T[k]))}" data-ass-trag="${k}" aria-label="Traguardo: ${esc(nome)}"></label></div>`).join("")}</div>`;
  }

  document.addEventListener("change", (e) => { const x = e.target.closest && e.target.closest("[data-ass-trag]"); if (!x) return; const T = get("ass_traguardi", {}), v = Math.max(0, Math.min(999, Math.round(+x.value || 0))); T[x.dataset.assTrag] = v; put("ass_traguardi", T); aggiorna(); });

  // ---------- 🤝 CERVELLO «DOPO LA PRATICA»: segue il cliente anche a pratica chiusa (scadenze dopo + rapporto umano) ----------
  const DOPO_REGOLE = [
    [/\b(cila|cilas|scia|permesso di costruire|pdc|ristruttur|manutenzione straordinaria|ampliament)/i, [["Comunicazione di fine lavori al Comune", 0], ["Agibilità (SCA) entro 15 giorni dalla fine lavori", 0]]],
    [/catast|docfa|accatast|frazionament|fusione|variazione/i, [["Controllare che la variazione catastale sia registrata in visura", 30]]],
    [/antincendi|\bcpi\b|vvf|vigili del fuoco/i, [["Rinnovo periodico di conformità antincendio (ogni 5 anni)", 1765]]],
    [/bonus|detrazion|ecobonus|sismabonus|superbonus|110|65%|50%/i, [["Ricordare al cliente la rata della detrazione nella dichiarazione dei redditi", 150]]],
    [/fotovoltaic|pompa di calore|caldai|impiant/i, [["Manutenzione e controllo annuale dell'impianto (libretto)", 335]]],
    [/condomin/i, [["Seguito con l'amministratore: verbale di fine lavori e riparto spese", 45]]],
  ];
  function dopoScadenze(p) {
    const t = p.titolo + " " + (p.note || ""), base = p.faseD || p.agg || Date.now(), out = [];
    DOPO_REGOLE.forEach(([rx, V]) => { if (rx.test(t)) V.forEach(([cosa, gg]) => out.push({ t: cosa, d: ymd(new Date(base + gg * 864e5)) })); });
    return out;
  }
  function cervelloDopo() {
    let n = 0;
    PR.filter((p) => p.stato !== "aperta" && !p.corso && (p.faseD || p.agg) && Date.now() - (p.faseD || p.agg) < 3 * 365 * 864e5).forEach((p) => {
      if (!p.dopo) { p.dopo = { voci: dopoScadenze(p), d: Date.now() }; n++; }
    });
    if (n) salvaLista();
    return n;
  }
  // un messaggio umano per il cliente, con il tono giusto per quel cliente: dopo 30 giorni dalla chiusura (poi lo fa «clienti da risentire»)
  async function messaggioDopo() {
    if (!haIA()) return false;
    const p = PR.find((x) => x.stato !== "aperta" && !x.corso && x.dopo && !x.dopo.msg && Date.now() - (x.faseD || x.agg || 0) > 30 * 864e5 && Date.now() - (x.faseD || x.agg || 0) < 120 * 864e5); if (!p) return false;
    const cl = cliente(p.cliente) || {}, prof = (cl.profilo || []).slice(-8).map((x) => "- " + maschera(x.t, p.id)).join("\n");
    const prossime = (p.dopo.voci || []).filter((v) => v.d >= ymd(new Date())).slice(0, 3).map((v) => `- ${v.t} (${v.d.split("-").reverse().join("/")})`).join("\n");
    const r = await rispondi(`Pratica chiusa da ${Math.floor((Date.now() - (p.faseD || p.agg)) / 864e5)} giorni: ${titoloAnon(p)}.${prof ? "\nCosa sappiamo del cliente (carattere, preferenze, preoccupazioni):\n" + prof : ""}${prossime ? "\nProssime cose da ricordargli:\n" + prossime : ""}`, { leggero: true, senzaStoria: true,
      sistema: `Scrivi un messaggio WhatsApp BREVE (massimo 5 righe) che il tecnico manda al cliente un mese dopo la fine della pratica, per sapere come va e farlo sentire seguito. Adatta il TONO a quello che sappiamo del cliente: rassicurante se è ansioso, essenziale se va di fretta, attento ai costi se ci tiene ai soldi, cordiale e semplice negli altri casi. Se ci sono scadenze utili, ricordane al massimo una. Niente vendita aggressiva. Dagli del lei. Comincia con «Gentile {{CLIENTE.NOME}},» e chiudi con {{TECNICO.NOME}}. Usa SOLO i segnaposto, mai nomi inventati. Niente altro testo.` });
    const t = String(r.testo || "").replace(/^```\w*|```$/g, "").trim(); if (!t) return false;
    p.dopo.msg = { t, d: Date.now() }; salvaLista(); squadraLog("dopo", `Messaggio pronto per il cliente di «${titoloAnon(p)}» (un mese dopo la chiusura)`);
    return true;
  }
  function bloccoDopo() {
    const oggiS = ymd(new Date()), tra = ymd(new Date(Date.now() + 30 * 864e5));
    const P = PR.filter((p) => p.stato !== "aperta" && !p.corso && p.dopo);
    const msg = P.filter((p) => p.dopo.msg && !p.dopo.msg.inviato && !p.dopo.msg.no), scad = P.flatMap((p) => (p.dopo.voci || []).filter((v) => !v.ok && v.d <= tra && v.d >= ymd(new Date(Date.now() - 60 * 864e5))).map((v, i) => ({ p, v, i })));
    if (!msg.length && !scad.length) return "";
    return `<div class="ass-pu-b"><b>🤝 Dopo la pratica <small>${msg.length + scad.length}</small></b>${scad.slice(0, 4).map(({ p, v }) => `<div class="ass-comp"><span><b>${esc(v.t)}</b><small>📁 ${esc(p.titolo)} · ${v.d < oggiS ? "⚠️ dal " : "entro il "}${esc(v.d.split("-").reverse().join("/"))}</small></span><button class="mini" data-ass-dopook="${p.id}|${esc(v.t)}">✔️ Fatto</button></div>`).join("")}${msg.slice(0, 2).map((p) => { const cl = cliente(p.cliente) || {}, t = compila(p.dopo.msg.t, p.id), tel = String(cl.tel || "").replace(/[^\d+]/g, "").replace(/^(?!\+|00)(3\d{8,9})$/, "39$1").replace(/^\+/, "");
      return `<div class="ass-comp"><span><b>💬 ${esc(cl.nome || "Cliente")} · ${esc(p.titolo)}</b><small>${esc(t.slice(0, 200))}${t.length > 200 ? "…" : ""}</small></span><span class="ass-vbtn">${tel ? `<a class="mini" href="https://wa.me/${esc(tel)}?text=${encodeURIComponent(t)}" target="_blank" rel="noopener" data-ass-dopoinv="${p.id}">📲 WhatsApp</a>` : ""}<button class="mini" data-ass-dopocopia="${p.id}">📋 Copia</button><button class="mini" data-ass-dopono="${p.id}">Non serve</button></span></div>`; }).join("")}<small class="ass-nota">Il messaggio lo mandi sempre tu: il tono è adattato a quello che lo studio sa del cliente.</small></div>`;
  }

  // ---------- 📝 CERVELLO DEI DOCUMENTI: al cambio di fase propone la bozza del passo dopo; se cambia una norma propone la versione aggiornata ----------
  // Regola della chat (v206): una domanda = una risposta, niente messaggi a catena. Il cervello prepara la PROPOSTA già pronta
  // (chi, cosa, perché) e tu la fai partire con un tocco; il tecnico responsabile della fase scrive la bozza.
  function proposteDocumenti() {
    const out = [], RG = registroNorme();
    PR.filter((x) => x.stato === "aperta" && !x.corso).forEach((p) => {
      if (p.docFase && !p.docFase.fatto && !p.docFase.no && p.docFase.fase === faseDi(p)) { const f = p.docFase.fase, R = FASE_RUOLI[f] || { cosa: [] };
        out.push({ p, k: "fase", tit: `Bozza per la fase «${(FASI.find((x) => x[0] === f) || [, f])[1]}»`, chi: respFase(p), testo: `📝 La pratica è passata alla fase «${(FASI.find((x) => x[0] === f) || [, f])[1]}» e il responsabile sei tu. Compiti della fase: ${R.cosa.join("; ")}.\nPrepara la bozza del primo documento che serve in questa fase, con le norme giuste e i dati del fascicolo. Se mancano dati, evidenzia i campi da completare e scrivi cosa chiedere e a chi. Se in questa fase non serve nessun documento, scrivi solo il prossimo passo concreto.` }); }
      if (!RG) return;
      const M = msgsDi(p.id);
      for (let i = M.length - 1; i >= 0; i--) { const m = M[i]; if (!m.doc || m.st !== "inviato" || m.autoAgg) continue;
        const cam = normeCitate(m.t).map((x) => RG.norme[kNorma(x.k)]).filter((R) => R && R.ultima && Date.parse(R.ultima.d) > (m.ed || m.d || 0)); if (!cam.length) continue;
        out.push({ p, k: "norma", i, tit: `Versione aggiornata di «${titoloDoc(m)}»`, chi: m.fig || p.fig, cam, testo: `⚖️ Il documento «${titoloDoc(m)}» è già stato consegnato ma cita norme cambiate dopo (${cam.map((R) => (R.breve || R.k) + " il " + R.ultima.d.split("-").reverse().join("/")).join(", ")}). Preparane la versione aggiornata alle norme vigenti, completa, e in una «NOTA PER TE» elenca cosa hai cambiato.` }); break; }
    });
    return out;
  }
  function bloccoDocumenti() {
    const L = proposteDocumenti(); if (!L.length) return "";
    return `<div class="ass-pu-b"><b>📝 Documenti da preparare <small>${L.length}</small></b>${L.slice(0, 4).map((x, j) => `<div class="ass-comp"><span><b>${esc(x.tit)}</b><small>📁 ${esc(x.p.titolo)} · lo prepara ${esc(nomeFig(x.chi))}</small></span><span class="ass-vbtn"><button class="mini ass-si" data-ass-docprep="${x.p.id}|${x.k}|${x.i ?? ""}">✍️ Prepara</button><button class="mini" data-ass-docno="${x.p.id}|${x.k}|${x.i ?? ""}">Non serve</button></span></div>`).join("")}<small class="ass-nota">Il cervello dei documenti li ha trovati da solo; con un tocco il tecnico giusto scrive la bozza nella chat della pratica.</small></div>`;
  }
  function cervelloDocumenti() { const n = proposteDocumenti().length, S = get("ass_squadra", {}); if (n && ((S.ultimi || {}).documenti || {}).n !== n) { squadraLog("documenti", `${n} document${n === 1 ? "o" : "i"} da preparare proposti (cambio di fase o norma cambiata)`); const S2 = get("ass_squadra", {}); S2.ultimi.documenti.n = n; put("ass_squadra", S2); } return n; }

  // ---------- 🧠 CERVELLO CAPO: decide chi lavora e quando (le richieste gratuite sono poche) e tiene il diario della squadra ----------
  const SQUADRA = [
    ["notizie", "📰", "Notizie", "GitHub, ogni ora, sempre", "Legge tutte le fonti e le Gazzette."],
    ["bufale", "🛡️", "Anti-bufala", "GitHub, sempre", "Scarta pesci d'aprile, smentite e toni sensazionali prima che arrivino ai tecnici."],
    ["smistatore", "📬", "Smistatore", "Cloudflare, ogni ora, anche ad app chiusa", "Collega subito le notizie nuove alle pratiche e fa lavorare il tecnico su quella pratica."],
    ["norme", "⚖️", "Norme con la data", "Cloudflare, anche ad app chiusa", "Se cambia una norma citata in una pratica dopo la sua apertura, avvisa subito e lo segna con la data."],
    ["stratega", "🧭", "Stratega", "Cloudflare, anche ad app chiusa", "Per ogni pratica 2-3 strade confrontate (più veloce, più economica, che rende di più) con bonus abbinati e un consiglio."],
    ["comuni", "🏛️", "Comuni", "Cloudflare, anche ad app chiusa", "Regolamento edilizio, piano, sportello e oneri di ogni comune dei clienti, verificati sul web."],
    ["checklist", "📋", "Checklist", "Cloudflare, anche ad app chiusa", "I requisiti di ogni pratica con norma e articolo; si rifà quando una norma cambia."],
    ["funzionario", "🧑‍⚖️", "Funzionario", "Cloudflare, anche ad app chiusa", "Prima che una pratica parta fa l'istruttoria come il funzionario più severo dell'ente: trova ogni motivo per bocciarla o chiedere integrazioni, con il rimedio."],
    ["fasi", "🚦", "Fasi", "telefono (servono i dati veri)", "Ogni fase della pratica ha il suo responsabile e i suoi compiti."],
    ["dopo", "🤝", "Dopo la pratica", "telefono (servono nome e numero del cliente)", "Scadenze dopo la chiusura e un messaggio umano al cliente, col tono giusto."],
    ["documenti", "📝", "Documenti", "telefono (scrive nella chat della pratica)", "Trova da solo le bozze da fare al cambio di fase e i documenti da aggiornare quando cambia una norma: un tocco e il tecnico giusto le scrive."],
  ];

  function squadraLog(chi, t, err) {
    const S = get("ass_squadra", {}); S.ultimi = S.ultimi || {}; S.ultimi[chi] = { d: Date.now(), t, err: !!err };
    S.log = [{ d: Date.now(), chi, t, err: !!err }, ...(S.log || [])].slice(0, 40); put("ass_squadra", S);
  }
  async function cervelloCapo(forza) {
    if (A.capoSq || (!forza && (A.attesa || document.hidden))) return;
    const S = get("ass_squadra", {}), giorno = ymd(new Date()); if (!forza && Date.now() - (S.giro || 0) < 6 * 36e5) return;
    A.capoSq = true; aggiorna();
    try {
      const B = S.giorno === giorno ? Object.assign({}, S.budget || {}) : {}; // richieste all'IA usate oggi da ogni cervello
      const usa = (k, max) => { if ((B[k] || 0) >= max && !forza) return false; B[k] = (B[k] || 0) + 1; return true; };
      // senza IA: subito, gratis
      const nNorme = cervelloNorme(); if (nNorme) squadraLog("norme", `${nNorme} cambi di norme segnati nelle pratiche con la data`);
      const nDopo = cervelloDopo(); if (nDopo) squadraLog("dopo", `${nDopo} pratiche chiuse seguite: scadenze dopo la chiusura preparate`);
      const nDub = (state.news || []).filter((n) => Date.now() - Date.parse(n.pubblicata || n.visto) < 7 * 864e5 && dubbia(n)).length;
      squadraLog("bufale", nDub ? `${nDub} notizie dubbie negli ultimi 7 giorni: restano fuori dalle pratiche` : "Nessuna notizia dubbia negli ultimi 7 giorni");
      // con l'IA: il capo decide l'ordine (prima le pratiche urgenti) e quanto può fare ognuno oggi
      cervelloDocumenti();
      // ☁️ con l'ufficio H24 acceso, stratega, comuni e checklist lavorano su Cloudflare anche ad app chiusa: il telefono non li ripete
      const h24 = h24Attivo() && !forza;
      if (haIA()) {
        const daRifare = PR.filter((p) => p.stato === "aperta" && !p.corso && (!p.ckn || p.ckn.vecchia) && (msgsDi(p.id).length || (p.fatti || []).length)).sort((a, b) => (a.prio || 2) - (b.prio || 2) || !!b.ckn - !!a.ckn)[0];
        if (!h24 && daRifare && usa("checklist", 2)) await cervelloChecklist(daRifare.id, false);
        const daStudiare = PR.filter((p) => p.stato === "aperta" && !p.corso && (msgsDi(p.id).length || (p.fatti || []).length) && Date.now() - ((p.strat || {}).d || 0) > 4 * 864e5).sort((a, b) => (a.prio || 2) - (b.prio || 2) || ((a.strat || {}).d || 0) - ((b.strat || {}).d || 0))[0];
        if (!h24 && daStudiare && usa("stratega", 2)) await cervelloStratega(daStudiare.id, false);
        const daIstruire = PR.filter(funzServe).sort((a, b) => (b.funzPresto ? 1 : 0) - (a.funzPresto ? 1 : 0) || (a.prio || 2) - (b.prio || 2) || ((a.funz || {}).d || 0) - ((b.funz || {}).d || 0))[0];
        if (!h24 && daIstruire && usa("funzionario", 3)) await cervelloFunzionario(daIstruire.id, false);
        if (!h24 && usa("comuni", 1) && !(await cervelloComuni())) B.comuni--;
        if (usa("dopo", 1) && !(await messaggioDopo())) B.dopo--;
      }
      const S2 = get("ass_squadra", {}); S2.giro = Date.now(); S2.giorno = giorno; S2.budget = B; put("ass_squadra", S2);
    } catch (e) { problema("Il cervello capo", e); } finally { A.capoSq = false; aggiorna(); }
  }
  setTimeout(() => quandoLibero(() => cervelloCapo(false).catch(() => {})), 70000);
  setInterval(() => { if (!document.hidden && !window.Leggera()) cervelloCapo(false).catch(() => {}); }, 30 * 60000);
  window.cervelloCapo = cervelloCapo; window._squadra = { controllaLavoro, rifaiSeServe, lezioniCervello, lezioniSquadra, bloccoAgenti, cervelloFunzionario, applicaFunz, funzServe, domandaFunz, estraiObiettivo, misureTraguardi, serveParere, dubbia, cervelloStratega, applicaStrat, applicaComune, applicaCkn, cambiateDopo, cervelloNorme, cervelloComuni, cervelloChecklist, cervelloDopo, messaggioDopo, cervelloDocumenti, proposteDocumenti, respFase, istrSquadra: (p) => istrSquadra(p) };
  function istrSquadra(p) { return p ? istrObiettivoPratica(p) + istrDate(p) + istrComune(p) + istrFase(p) + istrCkn(p) + istrStrat(p) + istrFunz(p) : ""; }
  // ---------- v213: idee dai progetti di agenti più usati (GitHub, GitLab…): 🔁 «rifai finché è giusto» (Ralph loop), 📋 lavagna comune,
  // 🧱 lavori a tappe, 📚 lezioni dagli errori, 🛡️ guardia contro il giro a vuoto. Il grosso gira su Cloudflare (ponte); qui le stesse
  // regole per i cervelli quando lavorano sul telefono, e il pannello per vedere tutto.
  // Stesso controllo del Worker (controllaLavoro in replica/ponte-cloudflare.js): tenerli uguali.
  function controllaLavoro(tipo, j, conWeb) {
    const P = [], url = (u) => /^https?:\/\//.test(String(u || "")), nf = (x) => Array.isArray(x) && x.some((f) => f && url(f.u));
    if (!j || typeof j !== "object") return ["la risposta non è nel formato richiesto (JSON)"];
    if (tipo === "strat") {
      const S = Array.isArray(j.strade) ? j.strade : [];
      if (S.length < 2) P.push("servono almeno 2 strade davvero diverse da confrontare");
      S.slice(0, 3).forEach((x, i) => { if (!(x && (x.passi || []).length)) P.push(`la strada ${i + 1} non ha i passi concreti`); if (!(x && (x.norme || []).length)) P.push(`la strada ${i + 1} non cita la norma su cui si basa`); });
      if (!String(j.consiglio || "").trim()) P.push("manca il consiglio su quale strada conviene e perché");
      if (conWeb && !nf(j.fonti)) P.push("mancano le fonti ufficiali con il link (usa i risultati della ricerca web)");
    } else if (tipo === "ckn") {
      const L = Array.isArray(j) ? j : [];
      if (L.length < 3) P.push("troppe poche voci: servono almeno 3 requisiti");
      const sn = L.filter((v) => !v || !v.norma || !v.art).length; if (sn) P.push(`${sn} voci senza norma e articolo esatti`);
      if (conWeb && L.length && L.filter((v) => v && url(v.link)).length < Math.ceil(L.length / 2)) P.push("meno di metà delle voci ha il link ufficiale alla norma");
    } else if (tipo === "comuni") {
      if (!(j.regolamento && j.regolamento.t) && !(j.piano && j.piano.t)) P.push("mancano il regolamento edilizio e il piano urbanistico del Comune");
      if (!(j.sue && j.sue.t)) P.push("manca come si presenta la pratica allo sportello unico del Comune");
      if (conWeb && !nf(j.fonti) && ![j.regolamento, j.piano, j.sue, j.oneri].some((x) => x && url(x.u))) P.push("nessun link ufficiale del Comune");
    }
    return P.slice(0, 6);
  }
  // 📚 lezioni per i cervelli: errori già trovati dal controllo (anche su Cloudflare) + lezioni dello studio più affidabili
  function lezioniSquadra() { return get("ass_lezioni", []).filter((x) => x && x.t && fidDi(x) >= 0.5).sort((a, b) => fidDi(b) - fidDi(a) || b.d - a.d).slice(0, 8).map((x) => maschera(x.t, x.pid).slice(0, 240)); }
  function lezioniCervello(tipo) {
    const E = (((get("ass_cervelli_h24", {}).lez) || {})[tipo] || []).concat((get("ass_lez_tel", {})[tipo] || [])).filter((x, i, a) => a.indexOf(x) === i).slice(0, 6), S = lezioniSquadra();
    return (E.length ? `\n\n=== ERRORI GIÀ FATTI DA QUESTO CERVELLO (il controllo dello studio li ha trovati: non ripeterli) ===\n${E.map((x) => "- " + x).join("\n")}` : "") + (S.length ? `\n\n=== LEZIONI DELLO STUDIO (imparate dal titolare) ===\n${S.map((x) => "- " + x).join("\n")}` : "");
  }
  // 🔁 rifai finché è giusto, sul telefono: UN secondo tentativo (le richieste del telefono sono preziose; su Cloudflare fino a 3)
  async function rifaiSeServe(tipo, r, j, domanda, opz) {
    const arr = tipo === "ckn", probl = controllaLavoro(tipo, j, (r.web || []).length > 0);
    if (!probl.length) return { j, r, probl, tent: 1 };
    const g = (x) => String(x).replace(/\d+/g, "N").trim(), L = get("ass_lez_tel", {}); L[tipo] = [...probl.map(g), ...(L[tipo] || [])].filter((x, i, a) => a.indexOf(x) === i).slice(0, 6); put("ass_lez_tel", L);
    try {
      const r2 = await rispondi(`${domanda}\n\nLA TUA RISPOSTA DI PRIMA:\n${String(r.testo || "").slice(0, 4000)}\n\nIl CONTROLLO dello studio ha trovato questi problemi:\n- ${probl.join("\n- ")}\nRifai la risposta COMPLETA correggendoli, usando i risultati della ricerca web. Rispondi solo con il JSON.`, opz);
      const t = String(r2.testo || ""); let j2 = null; try { j2 = JSON.parse(arr ? t.slice(t.indexOf("["), t.lastIndexOf("]") + 1) : t.slice(t.indexOf("{"), t.lastIndexOf("}") + 1)); } catch (e) { j2 = null; }
      const p2 = j2 ? controllaLavoro(tipo, j2, (r2.web || []).length > 0) : null;
      if (j2 && p2.length < probl.length) return { j: j2, r: r2, probl: p2, tent: 2 };
      return { j, r, probl, tent: 1, peggio: true };
    } catch (e) { if (e.message === "ANNULLATO" || e.message === "CHIAVE") throw e; squadraLog(tipo === "strat" ? "stratega" : tipo === "ckn" ? "checklist" : "comuni", "🔁 Secondo tentativo non riuscito (" + String(e.message || e).slice(0, 80) + "): tengo il primo, con dubbi", true); }
    return { j, r, probl, tent: 1 };
  }
  function bloccoAgenti() {
    const W = get("ass_cervelli_h24", {}), LV = (W.lavagna || []).slice().reverse(), pz = Object.entries(W.pausa || {}).filter(([, t]) => t > Date.now()), N = { strat: "🧭 Stratega", ckn: "📋 Checklist", comuni: "🏛️ Comuni", funz: "🧑‍⚖️ Funzionario" };
    const lez = Object.entries(Object.assign({}, get("ass_lez_tel", {}), W.lez || {})).filter(([, v]) => (v || []).length), oraIt = (d) => new Date(d).toLocaleString("it-IT", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
    return `<details><summary><small>📋 Lavagna dei cervelli${LV.filter((x) => !x.fatto).length ? ` · ${LV.filter((x) => !x.fatto).length} lavori in attesa` : ""}</small></summary>
      <p class="ass-nota">Quando un cervello trova qualcosa che serve a un altro, lo scrive qui e il capo glielo passa al giro dopo: notizia nuova → stratega, norma cambiata → checklist, strada nuova → funzionario, funzionario che boccia → stratega.</p>
      ${LV.length ? LV.map((x) => `<small class="ass-nota">${x.fatto ? (x.esito === "niente di nuovo" ? "⚪" : x.esito === "non riuscito" ? "🔴" : "✅") : "⏳"} ${oraIt(x.d)} · da ${esc(x.da)} a ${esc(N[x.per] || x.per)} · ${esc(x.titolo || "")}: ${esc(String(x.t || "").slice(0, 160))}</small>`).join("") : `<small class="ass-nota">Vuota per ora${h24On() ? "" : ": serve l'ufficio H24 acceso"}.</small>`}</details>
      <details><summary><small>🛡️ Controlli e lezioni${pz.length ? " · ⏸️ " + pz.length + " in pausa" : ""}</small></summary>
      <p class="ass-nota">🔁 Ogni risultato passa dal controllo dello studio (norme con l'articolo, link ufficiali, passi concreti, fonti): se manca qualcosa il cervello lo rifà sapendo cosa correggere, fino a 3 volte su Cloudflare. 🧱 Se il lavoro si interrompe a metà, riparte dalla tappa dov'era. 🛡️ Se esce lo stesso risultato di prima non ti disturba; dopo 3 errori di fila quel cervello si ferma 12 ore per non sprecare richieste.</p>
      ${W.tappa ? `<small class="ass-nota">🧱 Lavoro a metà: ${esc(N[W.tappa.lavoro] || W.tappa.lavoro)}, tappa «${esc({ web: "ricerca web", ia: "risposta", ctrl: "controllo" }[W.tappa.passo] || W.tappa.passo)}»: riparte al prossimo giro.</small>` : ""}
      ${pz.map(([k, t]) => `<small class="ass-nota">⏸️ ${esc(N[k] || k)} in pausa fino alle ${new Date(t).toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" })} (3 errori di fila).</small>`).join("")}
      ${lez.length ? lez.map(([k, v]) => `<small class="ass-nota">📚 <b>${esc(N[k] || k)}</b> ha imparato: ${v.slice(0, 4).map(esc).join("; ")}</small>`).join("") : `<small class="ass-nota">📚 Nessun errore da ricordare per ora.</small>`}
      ${W.no ? `<small class="ass-nota">👎 ${W.no} proposte che hai rifiutato su Telegram: i tecnici notturni non le ripropongono.</small>` : ""}</details>`;
  }
  // pannello «La squadra dei cervelli» in cima al Cervello
  function pannelloCervelli() {
    const S = get("ass_squadra", {}), U = S.ultimi || {}, h24 = get("ass_h24_stato", {}), sm = get("ass_smist_h24", {}), quando = (d) => { const m = Math.round((Date.now() - d) / 6e4); return m < 60 ? `${m} min fa` : m < 1440 ? `${Math.round(m / 60)} ore fa` : new Date(d).toLocaleDateString("it-IT", { day: "numeric", month: "short" }); };
    const riga = ([k, ic, nome, dove, cosa]) => {
      let u = U[k];
      if (k === "smistatore") u = sm.ultimo ? { d: sm.ultimo, t: sm.errore ? "Errore: " + sm.errore : `${sm.giri || 0} giri, ${sm.collegate || 0} notizie collegate alle pratiche${sm.dubbie ? ", " + sm.dubbie + " dubbie scartate" : ""}`, err: !!sm.errore } : h24On() ? null : { t: "Serve l'ufficio H24 acceso (pannello 🔑) e il codice del ponte aggiornato." };
      const W = (get("ass_cervelli_h24", {}).log || []).find((x) => ({ strat: "stratega", ckn: "checklist", comuni: "comuni", norme: "norme", funz: "funzionario" })[x.chi] === k);
      if (W && (!u || !u.d || W.d > u.d)) u = { d: W.d, t: "Ufficio H24: " + W.t, err: W.err };
      if (k === "notizie") { const n = (state.news || []).filter((x) => Date.now() - Date.parse(x.visto || x.pubblicata) < 864e5).length; u = { d: Date.parse((window.state || {}).aggiornato || "") || Date.now(), t: `${n} notizie nelle ultime 24 ore` }; }
      if (k === "fasi") { const P = PR.filter((p) => p.stato === "aperta" && !p.corso); u = { t: P.length ? P.slice(0, 3).map((p) => `${titoloAnon(p)}: ${nomeFig(respFase(p))}`).join(" · ") : "Nessuna pratica aperta" }; }
      const pall = !u ? "⚪" : u.err ? "🔴" : u.d && Date.now() - u.d < 864e5 ? "🟢" : "🟡";
      return `<div class="ass-comp"><span><b>${pall} ${ic} ${nome}</b><small>${esc(cosa)} <i>${esc(dove)}</i></small>${u && u.t ? `<small class="ass-nota">${u.d ? quando(u.d) + ": " : ""}${esc(u.t)}</small>` : ""}</span></div>`;
    };
    return `<details class="ass-pu-b ass-squadra"${A.sqAperta ? " open" : ""}><summary><b>🤖 La squadra dei cervelli</b> <small>${A.capoSq ? "il capo sta facendo il giro…" : S.giro ? "ultimo giro del capo " + quando(S.giro) : "il capo passa da solo ogni 6 ore"}</small></summary>
      <p class="ass-nota">Tanti piccoli cervelli, ognuno con un mestiere, coordinati dal 🧠 capo: decide chi lavora e quando, prima le pratiche urgenti, senza sprecare le richieste gratuite. 🟢 ha lavorato oggi · 🟡 in attesa · 🔴 problema · ⚪ spento.</p>
      ${SQUADRA.map(riga).join("")}
      ${(S.log || []).length ? `<details><summary><small>📒 Diario del capo</small></summary>${[...(S.log || []), ...(get("ass_cervelli_h24", {}).log || []).map((x) => Object.assign({}, x, { chi: ({ strat: "stratega", ckn: "checklist", funz: "funzionario" })[x.chi] || x.chi, t: "☁️ " + x.t }))].sort((a, b) => b.d - a.d).slice(0, 15).map((x) => `<small class="ass-nota">${x.err ? "🔴" : "•"} ${quando(x.d)} · ${esc((SQUADRA.find((y) => y[0] === x.chi) || [, ""])[1])} ${esc(x.t)}</small>`).join("")}</details>` : ""}
      ${bloccoAgenti()}
      <button class="mini ass-si" data-ass-capogiro${A.capoSq ? " disabled" : ""}>▶️ Fai fare un giro adesso</button></details>`;
  }
  function renderComuni() {
    const C = get("ass_comuni", {}), S = comuniDaSeguire();
    const L = [...S.entries()].map(([k, nome]) => ({ k, nome, c: C[k] }));
    return L.map(({ k, nome, c }) => `<div class="ass-cvoce"><b>🏛️ ${esc(nome)}</b>${c ? COMUNI_VOCI.map(([v, ic, tit]) => { const x = c[v]; if (Array.isArray(x)) return x.length ? `<p>${ic} <b>${tit}:</b> ${x.map(esc).join("; ")}</p>` : ""; return x && x.t ? `<p>${ic} <b>${tit}:</b> ${esc(x.t)}${x.u ? ` <a href="${esc(x.u)}" target="_blank" rel="noopener">apri</a>` : ""}</p>` : ""; }).join("") + `<small>${c.web ? "✅ verificata sul web" : "⚠️ senza verifica web"} il ${dIt(c.d)}${(c.fonti || []).length ? " · " + c.fonti.slice(0, 4).map((f) => `<a href="${esc(f.u)}" target="_blank" rel="noopener">${esc(f.t)}</a>`).join(", ") : ""}</small>` : `<p class="ass-nota">Scheda non ancora pronta: il capo la fa preparare presto.</p>`}<button class="mini" data-ass-comagg="${esc(nome)}"${A.comIn ? " disabled" : ""}>${A.comIn === k ? "⏳ Sto cercando…" : c ? "🔄 Aggiorna" : "🔎 Prepara adesso"} (1 richiesta)</button></div>`).join("")
      + `<small class="ass-nota">I comuni seguiti sono Caserta e quelli degli immobili delle tue pratiche. I tecnici leggono la scheda del comune quando lavorano su una pratica di quel comune. Si aggiornano da sole ogni mese.</small>`;
  }
  document.addEventListener("click", (e) => {
    const t = e.target;
    if (t.closest("[data-ass-capogiro]")) { A.sqAperta = true; cervelloCapo(true).catch(() => {}); return; }
    const ca = t.closest("[data-ass-comagg]"); if (ca) { cervelloComuni(ca.dataset.assComagg).catch(() => {}); return; }
    const sg = t.closest("[data-ass-strat]"); if (sg) { A.strErr = ""; cervelloStratega(sg.dataset.assStrat, true).catch(() => {}); return; }
    const fz = t.closest("[data-ass-funz]"); if (fz) { A.fzErr = ""; cervelloFunzionario(fz.dataset.assFunz, true).catch(() => {}); return; }
    const fr = t.closest("[data-ass-funzr]"); if (fr) { const [pid, i] = fr.dataset.assFunzr.split("|"), p = pratica(pid), r = p && p.funz && p.funz.rischi[+i]; if (r) { r.ok = !r.ok || undefined; A.trCache = null; salvaLista(); aggiorna(); } return; }
    const ob = t.closest("[data-ass-obp]"); if (ob) { A.obpEdit = ob.dataset.assObp; aggiorna(); setTimeout(() => { const x = document.getElementById("ass-obp-t"); if (x) x.focus(); }, 50); return; }
    if (t.closest("[data-ass-obpannulla]")) { A.obpEdit = null; aggiorna(); return; }
    const os = t.closest("[data-ass-obpsalva]"); if (os) { const p = pratica(os.dataset.assObpsalva), x = document.getElementById("ass-obp-t"), v = x ? x.value.trim().slice(0, 300) : ""; if (p) { if (v) p.obiettivo = { t: v, da: "titolare", d: Date.now() }; else delete p.obiettivo; salvaLista(); } A.obpEdit = null; aggiorna(); return; }
    const ck = t.closest("[data-ass-ckn]"); if (ck) { A.cknErr = ""; cervelloChecklist(ck.dataset.assCkn, true).catch(() => {}); return; }
    const cv = t.closest("[data-ass-cknv]"); if (cv && !t.closest("a")) { const [pid, i] = cv.dataset.assCknv.split("|"), p = pratica(pid), v = p && p.ckn && p.ckn.voci[+i]; if (v) { v.ok = !v.ok || undefined; salvaLista(); aggiorna(); } return; }
    const dk = t.closest("[data-ass-dopook]"); if (dk) { const [pid, cosa] = dk.dataset.assDopook.split("|"), p = pratica(pid); if (p && p.dopo) { (p.dopo.voci || []).forEach((v) => { if (v.t === cosa) v.ok = Date.now(); }); (p.fatti = p.fatti || []).push({ t: "Fatto dopo la chiusura: " + cosa, fig: p.fig, d: Date.now() }); salvaLista(); aggiorna(); } return; }
    const di = t.closest("[data-ass-dopoinv]"); if (di) { const p = pratica(di.dataset.assDopoinv); if (p && p.dopo && p.dopo.msg) { p.dopo.msg.inviato = Date.now(); (p.fatti = p.fatti || []).push({ t: "Mandato al cliente il messaggio di un mese dopo la chiusura", fig: p.fig, d: Date.now() }); salvaLista(); setTimeout(aggiorna, 500); } return; }
    const dc = t.closest("[data-ass-dopocopia]"); if (dc) { const p = pratica(dc.dataset.assDopocopia); if (p && p.dopo && p.dopo.msg) { navigator.clipboard && navigator.clipboard.writeText(compila(p.dopo.msg.t, p.id)).catch(() => {}); dc.textContent = "Copiato ✓"; } return; }
    const dp = t.closest("[data-ass-docprep], [data-ass-docno]"); if (dp) { const no = !!dp.dataset.assDocno, [pid, k, i] = (dp.dataset.assDocprep || dp.dataset.assDocno).split("|"), x = proposteDocumenti().find((y) => y.p.id === pid && y.k === k && String(y.i ?? "") === i); if (!x) return;
      if (k === "fase") { if (no) x.p.docFase.no = Date.now(); else x.p.docFase.fatto = Date.now(); } else { const M = msgsDi(pid); M[+i].autoAgg = Date.now(); put("ass_p_" + pid, M); }
      salvaLista(); if (!no) { if (k === "norma") { x.p.notaNorme = x.cam.map((R) => `${R.breve || R.k}: ultima modifica il ${R.ultima.d} con ${R.ultima.atto}`).join("\n").slice(0, 1500); salvaLista(); } A.aperta = pid; A.ptab = "chat"; invia(x.testo, { pid, fig: x.chi }); } aggiorna(); return; }
    const dn = t.closest("[data-ass-dopono]"); if (dn) { const p = pratica(dn.dataset.assDopono); if (p && p.dopo && p.dopo.msg) { p.dopo.msg.no = Date.now(); salvaLista(); aggiorna(); } return; }
  });
  // ==================== fine SQUADRA DEI CERVELLI ====================
  setInterval(() => { if (!document.hidden && !window.Leggera()) vantaggiGiorno().catch((e) => problema("Vantaggi del giorno", e)); }, 20 * 60000);
  function pannelloVantaggi(p) {
    const vt = p.vant || {}, V = vt.voci || [], inCorso = (A.vtIn || {})[p.id];
    const quando = vt.t ? new Date(vt.t).toLocaleString("it-IT", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "";
    let h = `<div class="ass-docs ass-vant"><b>💰 Vantaggi per questa pratica</b><p class="ass-nota">Bonus, detrazioni, contributi, agevolazioni, sconti, offerte e procedure più convenienti che si possono sfruttare per questo cliente. ${vt.t ? `Aggiornata il ${quando}${vt.web ? " · ✅ verificata sul web" : " · ⚠️ senza verifica sul web: ricontrolla le fonti (metti la chiave Tavily o Jina nel pannello 🔑)"}${vt.ctrl ? ` · 🔍 doppio controllo di ${esc(vt.ctrl.mod || "una seconda IA")}` : ""}.` : "Non ancora cercati."} L'app la ricontrolla da sola e ti avvisa quando esce qualcosa di nuovo.</p>`;
    h += `<button class="mini ass-si" data-ass-vtcerca${inCorso ? " disabled" : ""}>${inCorso ? "⏳ Sto cercando (verifico sul web)…" : vt.t ? "🔄 Ricontrolla adesso" : "🔎 Cerca i vantaggi adesso"}</button>`;
    if (A.vtErr) h += `<p class="ass-err">${esc(A.vtErr)}</p>`;
    if (vt.t && !V.length) h += `<p>Per ora non ho trovato vantaggi sicuri per questa pratica. Ricontrollo ogni giorno.</p>`;
    h += V.map((v, i) => `<div class="ass-vt${v.nuovo ? " vt-nuovo" : ""}"><div class="ass-vt-t">${VT_TIPI[v.tipo] || "💡"} <b>${esc(v.tit)}</b>${v.nuovo ? ' <span class="ass-vt-new">NUOVO</span>' : ""}${v.quanto ? `<span class="ass-vt-q">${esc(v.quanto)}</span>` : ""}</div>${v.ctrl === "ok" ? `<p class="ass-ctrl ok"><small>✅ confermato dal doppio controllo</small></p>` : v.ctrl === "dubbio" ? `<p class="ass-ctrl dubbio"><small>⚠️ <b>Da verificare:</b> ${esc(v.ctrlN || "la seconda IA non è d'accordo")}</small></p>` : ""}
      ${v.perche ? `<p>${esc(v.perche)}</p>` : ""}${v.come ? `<p><small>👉 ${esc(v.come)}</small></p>` : ""}${v.scad ? `<p><small>⏰ Scadenza: <b>${esc(v.scad)}</b></small></p>` : ""}${v.serve ? `<p><small>❓ Da chiedere al cliente: ${esc(v.serve)}</small></p>` : ""}
      <div class="ass-vbtn">${v.link ? `<a class="mini" href="${esc(v.link)}" target="_blank" rel="noopener">🔗 ${esc(v.fonte || "Fonte")}</a>` : v.fonte ? `<small>${esc(v.fonte)}</small>` : ""}<button class="mini" data-ass-vtchat="${i}">💬 Approfondisci</button><button class="mini" data-ass-vtno="${i}">✖ Non interessa</button></div></div>`).join("");
    if ((vt.fonti || []).length) h += `<details><summary>🌐 Fonti consultate</summary>${vt.fonti.map((f) => `<a href="${esc(f.u)}" target="_blank" rel="noopener">${esc(f.t || f.u)}</a>`).join("<br>")}</details>`;
    return h + "</div>";
  }
  setTimeout(() => { if (!window.Leggera() && (state.news || []).length) smistamento(false).catch((e) => problema("Smistamento delle novità sulle pratiche", e)); }, 25000);
  setInterval(() => { if (!document.hidden && !window.Leggera() && (state.news || []).length) smistamento(false).catch((e) => problema("Smistamento delle novità sulle pratiche", e)); }, 30 * 60000);
  window._smistamento = smistamento;
  window._avvisoNovita = avvisoNovita;
  function pannelloOpp(p) {
    const L = oppPer(p); if (!L.length) return "";
    const dt = (n) => new Date(Date.parse(n.pubblicata || n.visto)).toLocaleDateString("it-IT", { day: "numeric", month: "short" });
    return `<div class="ass-opp"><b>💡 ${L.length === 1 ? "Una novità che può servire" : "Novità che possono servire"} a questa pratica</b>${L.map(({ n, com, scad, euro }) => `<div class="ass-opp-i"><a href="${esc(n.link)}" target="_blank" rel="noopener">${esc(n.titolo)}</a><small>${esc(n.fonte_nome || "")} · ${dt(n)}${n.normativa ? " · normativa" : ""} · in comune con la pratica: ${(com || []).map(esc).join(", ")}${scad ? ` · ⏰ ${esc(scad.c)} ${esc(scad.d.split("-").reverse().join("/"))}` : ""}${euro ? ` · 💶 ${esc(euro)}` : ""}</small><span class="ass-kbtn">${((p.opp || {}).avvisati || []).includes(n.id) ? `<small>📣 commentata in chat</small>` : `<button class="mini ass-si" data-ass-oppchiedi="${p.id}|${n.id}">📣 Commentala ora</button>`}<button class="mini" data-ass-oppno="${p.id}|${n.id}">Non serve</button></span></div>`).join("")}</div>`;
  }
  // 🔔 avvisi ad app chiusa (ntfy) + calendario delle scadenze + avvisi dei tecnici in chat
  let CFGA = null;
  function pannelloAvvisi() {
    if (!CFGA) { CFGA = {}; fetch("data/catasto/config.json").then((r) => r.json()).then((j) => { CFGA = j; aggiorna(); }).catch(() => {}); }
    const tp = CFGA.topic_avvisi || "", ics = new URL("data/scadenze.ics", location.href).href.replace(/^https?:/, "webcal:");
    return `<div class="ass-nuova"><div class="ass-fald-top"><b>Avvisi e agenti</b><button class="mini" data-ass-avvisi>Chiudi</button></div>
      <p class="ass-nota">Come arrivano gli avvisi (scelta tua): <b>scadenze e agenda</b> come notifiche dell'app sul telefono; <b>urgenti</b> e il <b>riepilogo del mattino con le notizie</b> su Telegram, anche ad app chiusa; dalle 22 alle 7 silenzio. Gli avvisi dei tecnici (soluzioni migliori, vantaggi nuovi per i clienti) usano gli stessi canali e non contengono mai il nome del cliente.</p>
      <div class="ass-comp"><span><b>Centro notifiche</b><small>Scegli cosa arriva, dove e a che ora. ${window.Notifiche && window.Notifiche.cfg().ntfy ? "ntfy è riacceso come riserva: le istruzioni sono nel Centro notifiche." : "ntfy è spento (si può riaccendere come riserva)."}</small></span><button class="mini ass-si" data-notifiche>Apri</button></div>
      <div class="ass-comp"><span><b>Scadenze nel calendario</b><small>Le scadenze trovate negli articoli compaiono da sole in Google Calendar.</small></span><a class="mini" href="https://calendar.google.com/calendar/r?cid=${encodeURIComponent(ics)}" target="_blank" rel="noopener">Aggiungi</a></div>
      ${window.Locale ? pannelloLocale() : ""}
      <label class="ass-chk"><input type="checkbox" data-ass-avvchat${get("ass_avvisi", "si") === "si" ? " checked" : ""}> 📣 Il tecnico della pratica avvisa da solo in chat quando esce una novità che la riguarda (verificata sul web, max 2 al giorno per pratica)</label></div>`;
  }
  // 📱 v229 IA SUL TELEFONO: catalogo dei modelli, prova di velocità, spazio, batteria e modalità riservata (idee della chat ChatGPT dell'11/12)
  function pannelloLocale() {
    const L = window.Locale, B = L.banco(), sc = L.scelto(), inM = A.locMem || {}, gb = (mb) => (mb / 1024).toFixed(1).replace(".", ",");
    if (!A.locMemChiesta && L.webgpu()) { A.locMemChiesta = true; L.inMemoria().then((m) => { A.locMem = m; aggiorna(); }).catch(() => {}); L.spazio().then((x) => { A.locSpazio = x; aggiorna(); }).catch(() => {}); L.batteria().then((b) => { A.locBat = b; }).catch(() => {}); }
    const sp = A.locSpazio, bat = A.locBat;
    const riga = (x) => { const b = B[x.id], att = x.id === sc, st = A["locm_" + x.id];
      return `<div class="ass-comp ass-locmod${att ? " on" : ""}"><span><b>${esc(x.nome)}${att ? " · in uso" : ""}</b><small>${esc(x.nota)} Serve ${gb(x.mb)} GB di memoria grafica.${inM[x.id] ? " ✅ Già nel telefono." : ""}</small>${b ? `<small class="ass-locb">⏱️ Parte in ${String(b.avvio).replace(".", ",")} s · prima parola in ${String(b.primo).replace(".", ",")} s · <b>${String(b.tps).replace(".", ",")} parole/s</b></small>` : ""}${st ? `<small class="ass-locb">${esc(st)}</small>` : ""}</span>
        <span class="ass-vbtn">${att ? "" : `<button class="mini" data-ass-locusa="${esc(x.id)}">Usa</button>`}<button class="mini" data-ass-locvel="${esc(x.id)}">⏱️ Prova</button>${inM[x.id] ? `<button class="mini" data-ass-locvia="${esc(x.id)}">🗑️</button>` : ""}</span></div>`; };
    const vel = Object.entries(B).sort((a, b) => b[1].tps - a[1].tps)[0];
    return `<div class="ass-whisper"><b>📱 IA sul telefono (gratis, anche senza rete)</b>
      <p class="ass-nota">Gira sulla scheda grafica del telefono: niente limiti di richieste e i dati non escono mai. Ogni modello si scarica una volta (col Wi-Fi) e resta nel telefono. Tocca <b>⏱️ Prova</b> per misurare la velocità vera sul tuo S25 Ultra e scegliere il migliore.</p>
      <div class="ass-comp"><span><b>🧠 Modelli, modalità e ordine delle IA</b><small>Si gestiscono in un punto solo: il Gestore IA (modelli scaricati e attivi, modalità Internet/Locale/Senza restrizioni, modalità riservata, staffetta, spazio).</small></span><button class="mini on" data-ass-gestore>Apri il Gestore IA</button></div>
      ${L.pronta && L.pronta() ? `<button class="mini" data-ass-locprova>🧪 Fai una domanda di prova</button><p class="ass-nota" id="ass-locprova">${esc(A.locProva || "")}</p>` : ""}
      ${["emb", "chat"].map((k) => `<div class="ass-comp"><span><b>${esc(L.M[k].nome)}</b><small>${esc(A["loc_" + k] || L.stato(k) || (k === "emb" ? "Capisce meglio quali novità toccano le tue pratiche." : "Risposte brevi quando non c'è rete, per telefoni senza scheda grafica."))}</small></span><button class="mini ass-si" data-ass-locprep="${k}">⬇️ Scarica</button></div>`).join("")}
      <small class="ass-nota">Le risposte tecniche importanti restano alle IA online con la verifica sul web; quella del telefono serve per bozze, ragionamenti, dati riservati e quando manca la rete.</small></div>`;
  }
  // ⚖️ agente norme: ricontrolla i documenti già consegnati
  function agenteNorme() {
    const RG = registroNorme(); if (!RG) return "";
    const out = [];
    PR.filter((p) => p.stato === "aperta").forEach((p) => msgsDi(p.id).forEach((m, i) => {
      if (!m.doc || m.st !== "inviato") return;
      const quando = m.ed || m.d || 0;
      normeCitate(m.t).forEach((x) => { const R = RG.norme[kNorma(x.k)]; if (R && R.ultima && Date.parse(R.ultima.d) > quando && !(m.normeViste || []).includes(R.k + R.ultima.d)) out.push({ p, i, m, x, R }); });
    }));
    if (!out.length) return "";
    return `<div class="ass-opp"><b>⚖️ Agente norme: documenti già consegnati da ricontrollare</b>${out.slice(0, 5).map((o) => `<div class="ass-opp-i"><span><b>${esc(o.m.doc === true ? (o.m.az || "Documento") : o.m.doc)}</b> · 📁 ${esc(o.p.titolo)}<small>cita ${esc(o.x.k)}, modificata il ${esc(o.R.ultima.d.split("-").reverse().join("/"))} con ${esc(o.R.ultima.atto)}${(o.R.ultima.art || []).length ? " (" + esc(o.R.ultima.art.slice(0, 5).join(", ")) + ")" : ""}</small></span><span class="ass-kbtn"><button class="mini ass-si" data-ass-vaip="${o.p.id}">Apri</button><button class="mini" data-ass-normevisto="${o.p.id}|${o.i}|${esc(o.R.k + o.R.ultima.d)}">Visto</button></span></div>`).join("")}</div>`;
  }
  function caffe() {
    const C = get("ass_caffe", {}); if (!C.righe || !C.righe.length || C.giorno !== new Date().toISOString().slice(0, 10) || get("ass_caffe_letto", "") === C.giorno) return "";
    return `<div class="ass-opp ass-caffe"><b>☕ Riunione del mattino</b>${C.righe.map((x) => { const a = FIGURE.find((f) => f.id === x.da) || {}, b = FIGURE.find((f) => f.id === x.a) || {}; return `<div class="ass-opp-i"><span>${a.ic || ""} <b>${esc(a.nome || "")}</b> → ${b.ic || ""} ${esc(b.nome || "")}: ${esc(x.t)}${x.link ? ` <a href="${esc(x.link)}" target="_blank" rel="noopener">fonte</a>` : ""}</span></div>`; }).join("")}<small class="ass-nota">Stanotte ognuno ha studiato le novità (verificate sul web) e stamattina se le sono passate: ora le sanno tutti e le useranno nelle pratiche.</small><button class="mini" data-ass-caffeok>Ok, letto</button></div>`;
  }
  function oppStudio() {
    const R = PR.filter((p) => p.stato === "aperta" && !p.corso).map((p) => ({ p, L: oppPer(p) })).filter((x) => x.L.length);
    if (!R.length) return "";
    return `<div class="ass-opp"><b>💡 Novità per le tue pratiche</b>${R.slice(0, 5).map(({ p, L }) => `<button class="ass-comp ass-comp-b" data-ass-vaip="${p.id}"><span><b>${esc(L[0].n.titolo)}</b><small>📁 ${esc(p.titolo)}${L.length > 1 ? ` · e altre ${L.length - 1}` : ""}</small></span></button>`).join("")}<small class="ass-nota">Trovate confrontando le notizie recenti con i dati e la chat di ogni pratica. Apri la pratica per chiedere allo studio se conviene.</small></div>`;
  }

  // ---------- 🗂️ BACHECA: fasi della pratica ----------
  const FASI = [["nuova", "🆕 Nuova"], ["corso", "🔧 In corso"], ["cliente", "⏳ Attendo il cliente"], ["inviata", "📤 Inviata"], ["chiusa", "✅ Chiusa"]];
  const faseDi = (p) => (p.stato !== "aperta" ? "chiusa" : p.fase && p.fase !== "chiusa" ? p.fase : p.n ? "corso" : "nuova");
  function spostaFase(p, f) { if (!p || !FASI.some((x) => x[0] === f)) return; if (f === "chiusa") p.stato = "archiviata"; else { p.stato = "aperta"; p.fase = f; } p.faseD = Date.now(); p.docFase = { fase: f, d: Date.now() }; salvaLista();
    // 🧑‍⚖️ v209: data dell'invio (per i traguardi) e prova del funzionario prima dei passi importanti
    if (f === "inviata" && !p.inviataD) p.inviataD = Date.now();
    if (f === "corso" || f === "inviata") funzionarioPresto(p);
    const ap = p.funz && f === "inviata" ? p.funz.rischi.filter((r) => r.grav === "alta" && !r.ok) : [];
    if (ap.length) A.avviso = { t: `⚠️ Il funzionario aveva trovato ${ap.length === 1 ? "1 rischio alto" : ap.length + " rischi alti"} ancora da sistemare: controlla prima di inviare.`, pid: p.id };
  }
  function renderBacheca() {
    const P = PR.filter((p) => !p.corso);
    return `<div class="ass-st-top"><b>🗂️ Bacheca delle pratiche</b></div><div class="ass-kanban">${FASI.map(([id, nome], k) => {
      let L = P.filter((p) => faseDi(p) === id).sort((a, b) => (b.faseD || b.agg) - (a.faseD || a.agg)); const tot = L.length; if (id === "chiusa") L = L.slice(0, 8);
      return `<div class="ass-kcol"><b>${nome} <small>${tot}</small></b>${L.map((p) => { const cl = cliente(p.cliente), gg = Math.floor((Date.now() - (p.faseD || p.agg || Date.now())) / 864e5);
        return `<div class="ass-kcard"><button class="ass-kt" data-ass-vaip="${p.id}"><b>${esc(p.titolo)}</b><small>${cl ? "👤 " + esc(cl.nome) + " · " : ""}${gg ? (gg === 1 ? "da 1 giorno" : "da " + gg + " giorni") : "da oggi"}${id === "cliente" && gg >= 7 ? " · ⚠️ sollecitare" : ""}${id !== "chiusa" ? " · 👤 " + esc(nomeFig(respFase(p))) : ""}</small></button><span class="ass-kbtn">${k ? `<button class="mini" data-ass-fase="${p.id}|${FASI[k - 1][0]}" aria-label="Fase precedente">◀</button>` : ""}${k < FASI.length - 1 ? `<button class="mini" data-ass-fase="${p.id}|${FASI[k + 1][0]}">${FASI[k + 1][1].split(" ")[0]} ▶</button>` : ""}</span></div>`; }).join("") || `<small class="ass-nota">Nessuna</small>`}</div>`; }).join("")}</div>
      <small class="ass-nota">Scorri di lato per le colonne. ▶ porta la pratica alla fase dopo; in «Chiusa» va in archivio. Tocca il titolo per aprirla.</small>`;
  }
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

  // ---------- 🏢 UFFICIO H24 su Cloudflare: lo stesso Worker del ponte, con il KV «STUDIO» e un orario Cron ----------
  // L'app manda una copia ANONIMA delle pratiche aperte (le stesse domande mascherate che già vanno alle IA) e le chiavi;
  // il Worker ogni ora fa ripensare una pratica a un tecnico, notifica subito e l'app ritira i risultati quando si apre.
  const h24On = () => !!ponte() && get("ass_h24", "si") === "si";
  const h24Pw = () => { let x = get("ass_h24_pw", ""); if (!x) { const a = new Uint8Array(24); crypto.getRandomValues(a); x = [...a].map((b) => b.toString(16).padStart(2, "0")).join(""); put("ass_h24_pw", x); } return x; };
  const h24Stato = () => get("ass_h24_stato", {});
  const h24Attivo = () => { const s = h24Stato(); return h24On() && s.ultimo && Date.now() - s.ultimo < 3 * 36e5; };
  async function h24Chiama(az, corpo) {
    const r = await fetch(ponte() + "/studio/" + az, { method: corpo ? "POST" : "GET", headers: { "x-studio": h24Pw(), ...(corpo ? { "Content-Type": "application/json" } : {}) }, body: corpo ? JSON.stringify(corpo) : undefined });
    const d = await r.json().catch(() => ({}));
    if (!r.ok || !d.ok) throw new Error(d.errore === "password" ? "password diversa: l'ufficio è collegato a un altro telefono" : d.errore === "manca il KV STUDIO" ? "manca il KV «STUDIO» nel Worker (passo 2)" : d.errore || "il ponte non risponde (codice " + r.status + ")");
    if (d.stato) put("ass_h24_stato", Object.assign({}, d.stato, { visto: Date.now() }));
    return d;
  }
  window.h24Chiama = h24Chiama;
  async function h24Sync() {
    if (!h24On()) return;
    const P = PR.filter((p) => p.stato === "aperta" && !p.corso && (msgsDi(p.id).length || (p.fatti || []).length)).sort((a, b) => (a.prio || 2) - (b.prio || 2)).slice(0, 40).map((p) => {
      const x = preparaSera(p); return { id: p.id, fig: p.fig, figNome: x.f.nome, titolo: titoloAnon(p), domanda: x.domanda, sistema: x.sistema, queryWeb: x.queryWeb, seraD: (p.sera || {}).d || 0, prio: p.prio || 2 };
    });
    const chiavi = {}; ["key", "okey", "gkey", "ckey", "zkey", "kkey", "rkey", "nkey", "lkey", "tkey", "jkey", "pokey", "xkey", "fkey"].forEach((k) => { chiavi[k] = get(K[k], ""); }); chiavi.omod = get("ass_omod", "");
    if (!libere()) { chiavi.kkey = chiavi.kkey || null; }
    const ntfy = get("ass_avvisi", "si") === "si" && (!window.Notifiche || window.Notifiche.cfg().ntfy) ? await fetch("data/catasto/config.json").then((x) => x.json()).then((c) => c.topic_avvisi || "").catch(() => "") : "";
    // ☀️ v203: agenda anonima per il Buongiorno su Telegram (scadenze dei prossimi giorni, urgenze del capo, pratiche ferme)
    const agenda = PR.filter((p) => p.stato === "aperta" && !p.corso).slice(0, 60).map((p) => ({ id: p.id, titolo: titoloAnon(p), prio: p.prio || 2, fase: faseDi(p), agg: p.agg || 0, perche: (p.capo || {}).perche || "",
      compiti: (p.compiti || []).filter((c) => !c.ok && c.d).sort((a, b) => a.d.localeCompare(b.d)).slice(0, 3).map((c) => ({ t: maschera(c.t, p.id).slice(0, 120), d: c.d, h: c.h || "" })) }));
    // 📬 v207: impronte ANONIME di tutte le pratiche per lo SMISTATORE del Worker (notizie nuove → pratiche, ogni ora anche ad app chiusa)
    const impronte = [...PR.filter((p) => p.stato === "aperta" && !p.corso), ...PR.filter((p) => p.stato !== "aperta" && !p.corso).sort((a, b) => (b.agg || 0) - (a.agg || 0)).slice(0, 10)].slice(0, 25)
      .map((p) => { const ap = p.stato === "aperta", base = { id: p.id, titolo: titoloAnon(p), stato: ap ? "aperta" : "archiviata", fig: nomeFig(p.fig), t: maschera(testoPratica(p), p.id).replace(/\s+/g, " ").slice(0, 380), comune: (p.imm || {}).comune || "" };
        // 🧭⚖️📋 v207: per i cervelli H24 (stratega, norme con la data, checklist) le pratiche aperte portano anche il contesto ANONIMO
        return ap ? Object.assign(base, { ctx: ctxPratica(p), prio: p.prio || 2, creata: p.creata || p.d || 0, categoria: (p.imm || {}).categoria || "", team: (p.team || []).map(nomeFig).join(", "), norme: normeDellaPratica(p).map((x) => kNorma(x.k)).slice(0, 15), serveCkn: !p.ckn || !!p.ckn.vecchia, stratD: (p.strat || {}).d || 0, serveFunz: funzServe(p), funzPresto: !!p.funzPresto, fzDom: funzServe(p) ? domandaFunz(p) : "", vant: ((p.vant || {}).voci || []).slice(0, 6).map((v) => v.tit).join("; ") }) : base; });
    const comuni = [...comuniDaSeguire().entries()].map(([k, nome]) => ({ k, nome, d: ((get("ass_comuni", {}))[k] || {}).d || 0 }));
    // ✈️ v212: i tecnici per il tasto «🧑‍🔧 Tecnico» di Telegram (solo nome e mestiere)
    // 📚 v226: con le fonti, le parole del settore (Telegram sceglie il tecnico giusto) e lo studio quotidiano già preparato
    const figure = FIGURE.map((f) => ({ id: f.id, nome: f.nome, ic: f.ic, ruolo: String(f.ruolo || "").slice(0, 300), parole: (PAROLE[f.id] || []).slice(0, 40), studio: preparaStudio(f) }));
    // 🤝 v218: la storia ANONIMA dei clienti per l'amico di fiducia (niente nome, telefono, email, CF: solo «[cliente]», tipo e Comune)
    const amici = get("ass_amici", "si") !== "si" ? [] : CL.filter((c) => c.nome && (PR.some((p) => p.cliente === c.id) || (c.profilo || []).length))
      .map((c) => ({ c, att: PR.some((p) => p.cliente === c.id && p.stato === "aperta"), d: (c.amico || {}).d || 0 }))
      .sort((a, b) => (b.att - a.att) || a.d - b.d).slice(0, 20)
      .map(({ c, att, d }) => { try { const x = preparaAmico(c); return { id: c.id, rif: x.rif, figNome: x.R.nome, ic: x.R.ic, attivo: att, d, domanda: x.domanda, sistema: x.sistema, queryWeb: x.queryWeb }; } catch (e) { problema("L'amico di fiducia", e); return null; } }).filter(Boolean);
    await h24Chiama("sync", { pratiche: P, agenda, impronte, comuni, figure, amici, missioni: window.Missioni ? window.Missioni.perH24() : [], sisMiss: window.Missioni ? window.Missioni.SIS : "", sisSmist: sisSmist(), sisStrat: sisStrat(), sisComuni: sisComuni(), sisCkn: sisCkn(), sisFunz: sisFunz(), chiavi, ntfy, notif: window.Notifiche ? window.Notifiche.perH24() : undefined, app: new URL(location.pathname, location.origin).href, sisCtrl: sisCtrl(4), lezioni: lezioniSquadra(), quando: Date.now() });
    put("ass_h24_sync", Date.now());
    // 👥 v214: le pagine dei clienti si aggiornano da sole (solo se è cambiato qualcosa)
    for (const p of PR.filter((x) => x.cli && x.cli.tok)) { try { if (!A.docs[p.id]) await caricaDocs(p.id); await pubblicaCliente(p, false); } catch (e) { problema("Pagina per il cliente", e); break; } }
  }
  window.h24Sync = h24Sync;
  async function h24Ritira() {
    if (!h24On()) return 0;
    const d = await h24Chiama("risultati"), presi = []; let n = 0;
    for (const x of d.risultati || []) {
      const p = pratica(x.pid);
      if (p && x.j && !((p.sera || {}).d > x.d)) { await applicaSera(x.pid, x.j, { modello: x.mod, web: x.web || [] }, x.ctrl, false); if (p.sera) p.sera.rid = x.id; if (!x.j.nulla) n++; }
      presi.push(x.id);
    }
    for (const x of d.chat || []) { const r = rispostaUfficio(x); if (r !== null) presi.push(x.id); if (r) n++; }
    // 🤝 v218: studi degli amici di fiducia fatti dall'ufficio H24 (la notifica l'ha già mandata l'ufficio)
    for (const x of d.amici || []) { if (applicaAmico(x.cid, x.testo, { web: x.web || [], mod: x.mod, ctrl: x.ctrl, rif: x.rif, auto: true, h24: true, d: x.d })) n++; presi.push(x.id); }
    for (const x of d.missioni || []) { try { if (window.Missioni && window.Missioni.applicaH24(x)) n++; } catch (e) { /* una missione che sbaglia non ferma il ritiro */ } presi.push(x.id); }
    if (d.amiciSt) put("ass_amici_h24", d.amiciSt);
    presi.push(...(await daTelegram(d)));
    presi.push(...(await daPaginaCliente(d)));
    // 📬 v207: notizie collegate dallo SMISTATORE del Worker: entrano nella memoria della pratica (niente messaggi in chat:
    // il tecnico le ha già studiate nel giro dell'ufficio e la soluzione arriva in «Portato da casa»)
    for (const h of d.smist || []) { const p = pratica(h.pid); if (p) { p.opp = p.opp || {}; if (!(p.opp.avvisati || []).includes(h.nid)) { p.opp.avvisati = [...(p.opp.avvisati || []), h.nid].slice(-100); p.nuoviAvvisi = (p.nuoviAvvisi || 0) + 1; (p.fatti = p.fatti || []).push({ t: `📬 Novità del ${String(h.data || "").split("-").reverse().join("/")} collegata dallo smistatore: «${h.nt}» (${h.f}${h.u ? ", " + h.u : ""}). Perché: ${h.perche}`, fig: p.fig, d: h.d || Date.now() }); n++; } } presi.push(h.id); }
    if (d.smistSt) put("ass_smist_h24", d.smistSt);
    // 🧭🏛️📋⚖️ v207: risultati dei cervelli che hanno lavorato su Cloudflare
    for (const x of d.cervelli || []) {
      const meta = { d: x.d, web: (x.web || []).length > 0, mod: x.mod, h24: true, ctrl: x.ctrl, fonti: (x.web || []).map((w) => ({ t: w.title, u: w.uri })) };
      if (x.tipo === "strat") { if (applicaStrat(x.pid, x.j, meta)) n++; }
      else if (x.tipo === "comuni") applicaComune(x.nome, x.j, meta);
      else if (x.tipo === "ckn") applicaCkn(x.pid, x.j, meta);
      else if (x.tipo === "funz") { if (applicaFunz(x.pid, x.j, meta)) n++; }
      else if (x.tipo === "norma") { const p = pratica(x.pid), id = x.k + "@" + x.dal; if (p && !(p.nrmVisti || []).includes(id)) { p.nrmVisti = [...(p.nrmVisti || []), id].slice(-200); (p.fatti = p.fatti || []).push({ t: `⚖️ Dal ${x.dal.split("-").reverse().join("/")} è cambiato ${x.breve}${x.nome ? " (" + x.nome + ")" : ""} con ${x.atto}${(x.art || []).length ? " (" + x.art.slice(0, 4).join(", ") + ")" : ""}. La pratica era partita il ${dIt(p.creata || p.d || Date.now())}: va controllato quale versione si applica.`, fig: p.fig, d: Date.now(), norma: x.k, dal: x.dal }); if (p.ckn && Date.parse(x.dal) > (p.ckn.d || 0)) p.ckn.vecchia = `${x.breve} è cambiato il ${x.dal.split("-").reverse().join("/")}`; salvaLista(); } }
      presi.push(x.id);
    }
    if (d.cervelliSt) put("ass_cervelli_h24", d.cervelliSt);
    // 📚 v226: studio dei settori fatto dall'ufficio H24
    for (const x of d.studioSet || []) { applicaStudio(x.fig, x.testo, x.web, { d: x.d, h24: true }); presi.push(x.id); }
    if (d.studioSetSt) { put("ass_studio_set_h24", d.studioSetSt); if (d.studioSetSt.errore && Date.now() - (d.studioSetSt.ultimo || 0) < 3 * 36e5 && !Object.values(d.studioSetSt.fatte || {}).some((t) => Date.now() - t < 864e5)) problema("Studio dei settori nell'ufficio H24", new Error(d.studioSetSt.errore)); }
    if ((d.smist || []).length) salvaLista();
    // domande affidate che l'ufficio non ha più (né in attesa né pronte): ripartono dall'app
    if (Array.isArray(d.attesa)) PR.forEach((p) => msgsDi(p.id).forEach((m) => { if (m.r === "u" && m.uff && !d.attesa.includes(p.id + ":" + m.d) && !(d.chat || []).some((x) => x.uD === m.d) && Date.now() - m.uff > 2 * 6e4) { delete m.uff; m.att = true; put("ass_p_" + p.id, msgsDi(p.id)); } }));
    if (presi.length) { await h24Chiama("presi", { ids: presi }); aggiorna(); }
    return n;
  }
  async function h24Giro() { try { await h24Ritira(); await h24Sync(); A.h24Err = ""; } catch (e) { A.h24Err = e.message; }
    try { const d = await (await fetch(ponte() + "/")).json(); put("ass_h24_chatok", !!(d && d.chat && d.ufficio)); segnaCF(d); } catch (e) {} }
  // ---------- 💬 chat che non si perde: se chiudi l'app mentre un tecnico risponde, la domanda passa all'ufficio H24 ----------
  const chatId = (c) => c.pid + ":" + c.uD;
  function h24ChatPresa(c) { if (h24On()) h24Chiama("presi", { ids: [chatId(c)] }).catch(() => {}); }
  function h24Affida() {
    const c = A.chatCorrente; if (!c || c.affidato || !c.msgs || !h24On() || get("ass_h24_chatok", false) !== true || !navigator.sendBeacon) return false;
    const p = pratica(c.pid); if (!p) return false;
    const msgs = c.msgs.map((m) => ({ role: m.role, content: String(m.content || "") })), peso = () => new TextEncoder().encode(JSON.stringify(msgs)).length;
    while (peso() > 56000 && msgs.length > 2) msgs.splice(1, 1); // via i messaggi più vecchi (la domanda e le istruzioni restano)
    if (peso() > 56000) msgs[0].content = msgs[0].content.slice(0, 24000);
    const corpo = JSON.stringify({ pw: h24Pw(), id: chatId(c), pid: c.pid, uD: c.uD, titolo: titoloAnon(p), fig: nomeFig(c.fig), msgs });
    let ok = false; try { ok = navigator.sendBeacon(ponte() + "/studio/chat", new Blob([corpo], { type: "text/plain" })); } catch (e) { ok = false; }
    if (!ok) return false;
    c.affidato = true; const M = msgsDi(c.pid), um = M.find((m) => m.r === "u" && m.d === c.uD); if (um) { um.uff = Date.now(); put("ass_p_" + c.pid, M); }
    return true;
  }
  window._h24Affida = h24Affida;
  // risposta finita dall'ufficio: va nella chat sotto la domanda, con i FATTI salvati nella memoria della pratica
  function rispostaUfficio(x) {
    const p = pratica(x.pid); if (!p) return false;
    const M = msgsDi(x.pid), um = M.find((m) => m.r === "u" && m.d === x.uD);
    if (!um || !(um.att || um.nr || um.uff || um.coda)) return false; // già risposto dall'app
    if (A.chatCorrente && A.chatCorrente.uD === x.uD && A.attesa) return null; // l'app ci sta ancora lavorando: decide lei
    let t = normTag(String(x.testo || "")); const nuovi = [];
    t = t.replace(/^[ \t]*(FATT[OI])(?: (?:DEL )?CLIENTE)?[ \t]*:[ \t]*(.+)$/gm, (y, a, t2) => { nuovi.push(t2.trim().slice(0, 200)); return ""; }).replace(/^[ \t]*(COMPITO|COINVOLGI|DOCUMENTO|CALCOLO|CERVELLO|NUOVA COMPETENZA|DECISIONE|LEZIONE|TAPPA|APPRESO|APRI):.*$/gm, "").trim();
    if (nuovi.length) { p.fatti = p.fatti || []; nuovi.forEach((t2) => { if (!p.fatti.some((y) => y.t.toLowerCase() === t2.toLowerCase())) p.fatti.push({ t: t2, fig: um.a || p.fig, d: Date.now() }); }); }
    delete um.att; delete um.nr; delete um.uff; delete um.coda;
    const k = M.indexOf(um); M.splice(k + 1, 0, { r: "a", fig: um.a || p.fig, t, mod: (x.mod || "IA") + " · ufficio H24", d: x.d || Date.now(), uff: true });
    put("ass_p_" + x.pid, M); p.agg = Date.now(); p.n = M.length; salvaLista();
    return true;
  }
  // all'apertura: i messaggi rimasti senza risposta (app chiusa a metà, o in coda) ripartono da soli
  async function riprendiSospesi() {
    if (A.attesa) return; // c'è già un lavoro in corso: ci si ripensa al prossimo ritorno nell'app
    if (h24On()) { try { await h24Ritira(); } catch (e) {} }
    if (A.attesa) return;
    const L = []; PR.forEach((p) => { if (p.stato !== "aperta") return; msgsDi(p.id).forEach((m) => { if (m.r === "u" && (m.att || m.coda)) L.push([p.id, m]); }); });
    for (const [pid, m] of L) {
      if (A.chatCorrente && A.chatCorrente.uD === m.d) continue;
      if (A.coda.some((j) => j.opz && j.opz.uD === m.d)) continue;
      if (m.uff && Date.now() - m.uff < 75 * 6e4 && h24On()) continue; // ci sta lavorando l'ufficio (al massimo fino al giro dell'ora)
      m.tent = (m.tent || 0) + 1; if (m.tent > 4) { delete m.att; delete m.coda; m.nr = true; m.tent = 0; put("ass_p_" + pid, msgsDi(pid)); continue; } // dopo 4 riprese a vuoto non si insiste: resta «Nessuna IA ha risposto» con il tasto Riprova
      if (m.nrp || !haIA()) { delete m.att; delete m.coda; m.nr = true; put("ass_p_" + pid, msgsDi(pid)); continue; }
      delete m.uff; invia(m.t, { pid, cliente: !!m.cli, fig: m.a, uD: m.d, tieniVoce: true });
    }
    if (L.length) aggiorna();
  }
  window._riprendiSospesi = riprendiSospesi;
  document.addEventListener("ia-cambiata", () => { if (A.impost || A.avvisi) setTimeout(() => aggiorna(), 50); }); // un cambio dell'IA in un punto aggiorna subito le impostazioni dello Studio aperte
  // v384 SORVEGLIANTE delle chat (Francesco: «si è fermata una chat vecchia»): la ripresa dei messaggi in sospeso non parte più solo una volta a 4 s ma ogni 30 s,
  // quando l'app torna visibile e appena un lavoro finisce; e se un lavoro resta fermo sullo stesso passo per 6 minuti (IA che non risponde mai) lo si ferma e il messaggio si riprova da solo.
  let _sig = "", _sigDa = 0;
  function sorvegliaChat() {
    if (document.hidden || window.__test_no_ripresa) return;
    try { scaldaNotizie(); } catch (e) { /* mai fermare l'app */ }
    if (A.attesa) {
      const s = String(A.passo || "") + "|" + String(A.inCorso || "") + "|" + A.coda.length;
      if (s !== _sig) { _sig = s; _sigDa = Date.now(); }
      else if (Date.now() - _sigDa > 6 * 60e3) { _sigDa = Date.now(); A.annullato = true; try { if (window.Locale && Locale.ferma) Locale.ferma(); if (A.ctrl) A.ctrl.abort(); (A.ctrls || []).forEach((c) => c.abort()); } catch (e) { /* ok */ } if (window.Popup) window.Popup.toast("Un lavoro era fermo da 6 minuti: l'ho fermato, il messaggio si riprova"); }
    } else { _sig = ""; riprendiSospesi().catch(() => {}); }
  }
  setTimeout(() => { try { scaldaNotizie(); } catch (e) { /* ok */ } }, 2500);
  setInterval(sorvegliaChat, 30000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) setTimeout(sorvegliaChat, 800); });
  setTimeout(() => { if (!window.__test_no_ripresa) riprendiSospesi(); }, 4000);
  window.addEventListener("pagehide", () => h24Affida());
  async function provaUfficio() {
    const out = $("#ass-esito-h24"), sc = (h) => { if (out) out.innerHTML = h; };
    if (!ponte()) { sc("Prima crea il ponte e incolla il suo indirizzo qui sopra."); return; }
    sc("⏳ Collego l'ufficio e gli mando le pratiche aperte (senza nomi)…");
    try { await h24Sync(); await h24Chiama("ora", {}); if (!get("ass_h24_collegato", 0)) put("ass_h24_collegato", Date.now()); sc(`✅ Ufficio collegato: ${PR.filter((p) => p.stato === "aperta" && !p.corso).length} pratiche aperte in studio. Il primo tecnico ci sta già pensando; poi lavora da solo ogni ora, anche col telefono spento.`); }
    catch (e) { sc("❌ " + esc(e.message)); }
  }
  // 🔍 controllo completo dal telefono: ponte, memoria STUDIO, password, pratiche ricevute, giri automatici ogni ora
  async function controllaUfficio() {
    const R = [], sc = () => { const out = $("#ass-esito-h24"); if (out) out.innerHTML = R.join("<br>"); }, hm = (t) => new Date(t).toLocaleString("it-IT", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
    if (!ponte()) { R.push("❌ Manca l'indirizzo del ponte (passo 8)."); return sc(); }
    R.push("⏳ Controllo…"); sc(); R.length = 0;
    try { const r = await fetch(ponte() + "/"), d = await r.json(); R.push(d.ponte ? "✅ Ponte raggiungibile" : "❌ All'indirizzo non risponde il ponte: ricontrolla l'indirizzo (passo 8)"); if (!d.ponte) return sc();
      R.push(d.ufficio ? "✅ Memoria STUDIO collegata" : "❌ Manca la memoria STUDIO (passo 9), oppure nel Worker c'è ancora il codice vecchio (ricopialo, passo 7)"); if (!d.ufficio) return sc();
      segnaCF(d); R.push(d.ai ? "✅ IA di Cloudflare accesa (gratis, anche per l'ufficio, la dettatura e le foto)" : "🆕 IA di Cloudflare spenta: aggiungi l'associazione «Workers AI» chiamata AI (passo 4 qui sotto)"); R.push(d.browser ? "✅ Lettura delle pagine accesa (i tecnici leggono anche le pagine fatte in JavaScript, gratis 10 minuti al giorno)" : "🆕 Lettura delle pagine spenta: aggiungi l'associazione «Browser Run» chiamata BROWSER (passo 5 qui sotto)");
      put("ass_h24_chatok", !!d.chat); R.push(d.chat ? "✅ Finisce le risposte della chat anche se chiudi l'app" : "🆕 Ricopia il codice del ponte (passo 1 qui sotto): così l'ufficio finisce anche le risposte della chat quando chiudi l'app"); }
    catch (e) { R.push("❌ Il ponte non risponde: ricontrolla l'indirizzo (passo 8)"); return sc(); }
    let st = {};
    try { await h24Sync(); const d = await h24Chiama("risultati"); st = d.stato || {}; R.push("✅ Password giusta: l'ufficio è tuo"); R.push(`✅ Pratiche aperte ricevute (senza nomi): ${st.inStudio || PR.filter((p) => p.stato === "aperta" && !p.corso).length}`); if ((d.risultati || []).length) R.push(`📬 ${d.risultati.length} risultati pronti: li porto adesso nelle pratiche`); }
    catch (e) { R.push("❌ " + esc(e.message)); return sc(); }
    let col = get("ass_h24_collegato", 0); if (!col) { col = Date.now(); put("ass_h24_collegato", col); }
    if (!st.ultimo) R.push("⏳ Nessun giro ancora: tocca «🏢 Collega l'ufficio» e ricontrolla tra un'ora");
    else {
      R.push(`🕒 Giri fatti: ${st.giri || 0} · ultimo: ${hm(st.ultimo)}${st.ultimoOk ? " · ultima proposta riuscita: " + hm(st.ultimoOk) : ""}`);
      if ((st.giri || 0) >= 2 && col && st.ultimo > col + 50 * 60000) R.push("✅ Lavora da solo ogni ora (l'orario Cron funziona)");
      else R.push("⏳ Per sapere se l'orario Cron (passo 10) funziona: ricontrolla tra un'ora e mezza. Se i giri sono aumentati senza che tu abbia toccato niente, lavora da solo.");
      if (Date.now() - st.ultimo > 3 * 36e5 && col && Date.now() - col > 3 * 36e5) R.push("❌ Nessun giro nelle ultime 3 ore: controlla il Cron «ogni ora» (passo 10)");
      if (st.errore) R.push("⚠️ Ultimo problema: " + esc(st.errore));
      // v211: se non ci sono proposte nuove da ore non è un guasto: ogni pratica viene ripensata al massimo ogni 20 ore (10 se urgente)
      // stesse pratiche che h24Sync manda al Worker; se una non è mai stata ripensata il Worker la prende al prossimo giro → niente «riposo»
      { const F = st.fatte || {}, AP = PR.filter((p) => p.stato === "aperta" && !p.corso && (msgsDi(p.id).length || (p.fatti || []).length));
        const pross = AP.map((p) => { const u = Math.max(F[p.id] || 0, (p.sera || {}).d || 0); return u ? u + (p.prio === 1 ? 10 : 20) * 36e5 : 0; });
        const min = pross.length ? Math.min(...pross) : 0;
        if (!st.errore && min > Date.now() && Date.now() - st.ultimo < 3 * 36e5 && st.ultimoOk && st.ultimo > st.ultimoOk) R.push(`😴 Tutto regolare, non è un guasto: ha già ripensato ${AP.length === 1 ? "all'unica pratica aperta e la riprende" : "a tutte le " + AP.length + " pratiche aperte e riprende ognuna"} dopo 20 ore (10 se urgente). Il prossimo lavoro verso ${hm(min)}.`); }
    }
    sc(); h24Ritira().catch(() => {});
  }
  function schedaUfficio() {
    const s = h24Stato(), att = h24Attivo();
    return `<div class="ass-kcard${att ? " on" : ""}"><div class="ass-khead"><b>🏢 Ufficio sempre acceso (H24)</b>${att ? '<b class="ass-ok">✅ Al lavoro</b>' : '<b class="ass-manca">❌ Non ancora acceso</b>'}</div>
        <small class="ass-nota">Usa lo stesso ponte. Ogni ora un tecnico ripensa a una pratica aperta (ricerca web, persona di casa con un altro mestiere, doppio controllo) e se trova una soluzione migliore ti arriva subito la notifica, anche col telefono spento. Su Cloudflare va solo una copia delle pratiche aperte SENZA nomi dei clienti, protetta da una password che crea l'app.${s.ultimo ? ` Ultimo giro: ${new Date(s.ultimo).toLocaleString("it-IT", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}${s.inStudio ? " · " + s.inStudio + " pratiche in studio" : ""}${s.errore ? " · ⚠️ " + esc(s.errore) : ""}.` : ""}</small>
        ${att && get("ass_cf_ok", null) === false ? `<p class="ass-nota">🆕 <b>Novità v200:</b> il tuo Worker può usare gratis i modelli IA di Cloudflare (Gemma 4, GLM, Nemotron). Ricopia il codice del ponte (passo 1) e aggiungi l'associazione <b>Workers AI</b> chiamata <b>AI</b> (passo 4).</p>` : ""}
        ${att && !get("ass_h24_chatok", false) ? `<p class="ass-nota">🆕 <b>Novità v198:</b> se chiudi l'app mentre un tecnico ti risponde, la risposta la finisce l'ufficio e ti arriva la notifica. Per accenderla: <b>📋 Copia il codice del ponte</b>, incollalo nel Worker su Cloudflare al posto del vecchio e tocca <b>Deploy</b>.</p>` : ""}
        <details class="ass-kguida"${att ? "" : " open"}><summary>Come si accende (3 passaggi, una volta sola)</summary><ol class="ass-nota">
          <li>Se il ponte esiste già: <b>📋 Copia il codice del ponte</b> qui sopra, apri il Worker <b>ponte</b> su Cloudflare → <b>Modifica codice</b>, incolla al posto del vecchio e <b>Deploy</b> (il codice nuovo contiene l'ufficio).</li>
          <li>Nel Worker <b>ponte</b> → <b>Impostazioni</b> (Settings) → <b>Associazioni</b> (Bindings) → <b>Aggiungi</b> → <b>KV namespace</b>. Nome della variabile: <b>STUDIO</b> (maiuscolo). Come namespace scegli <b>Crea nuovo</b> e chiamalo <b>studio</b>. Salva.</li>
          <li>Sempre in <b>Impostazioni</b> → <b>Trigger</b> (Trigger events) → <b>Aggiungi</b> → <b>Cron</b> → scegli <b>ogni ora</b> (oppure scrivi <b>0 * * * *</b>). Salva. Poi torna qui e tocca <b>🏢 Collega l'ufficio</b>.</li>
          <li>☁️ <b>IA di Cloudflare (gratis, consigliata)</b>: sempre in <b>Impostazioni</b> → <b>Associazioni</b> (Bindings) → <b>Aggiungi</b> → <b>Workers AI</b>. Nome della variabile: <b>AI</b> (maiuscolo). Salva e tocca <b>🔍 Controlla l'ufficio</b>. Da quel momento l'ufficio, la chat, la dettatura delle riunioni e le foto hanno un'IA in più tutta tua: circa un centinaio di risposte al giorno, senza carta.</li>
          <li>📖 <b>Lettura delle pagine (gratis, v210)</b>: sempre in <b>Impostazioni</b> → <b>Associazioni</b> (Bindings) → <b>Aggiungi</b> → <b>Browser Run</b> (può chiamarsi anche «Browser Rendering»). Nome della variabile: <b>BROWSER</b> (maiuscolo). Poi in <b>Impostazioni</b> → <b>Runtime</b> → <b>Data di compatibilità</b> metti una data dal <b>2026-03-24</b> in poi (va bene quella di oggi). Salva, ricopia il codice del ponte, tocca <b>Deploy</b> e poi <b>🔍 Controlla l'ufficio</b>. Da quel momento, se incolli un link in chat o se la fonte ufficiale è una pagina fatta in JavaScript, il tecnico la legge intera (10 minuti di browser al giorno, senza carta).</li></ol></details>
        <div class="ass-vbtn"><button class="mini ass-si" data-ass-h24prova>🏢 Collega l'ufficio</button><button class="mini" data-ass-h24ctrl>🔍 Controlla l'ufficio</button><button class="chip${get("ass_h24", "si") === "si" ? " on" : ""}" data-ass-h24tog>${get("ass_h24", "si") === "si" ? "Acceso" : "Spento"}</button></div>
        <p class="ass-nota ass-kesito" id="ass-esito-h24">${esc(A.h24Err || "")}</p>${pannelloTelegram()}</div>`;
  }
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

  // ---------- ☀️ BUONGIORNO DELLO STUDIO, 💤 CLIENTI DORMIENTI, 🎯 OBIETTIVI (idee dal repo claude-chief-of-staff) ----------
  const obiettivi = () => String(get("ass_obiettivi", "") || "").trim();
  function istrObiettivi() {
    const o = obiettivi(), tr = istrTraguardi(); if (!o) return tr;
    return tr + `\n\nOBIETTIVI DELLO STUDIO (scelti dal titolare, valgono per tutti i tecnici)\n${o.slice(0, 1500)}\n- Orienta consigli, priorità e proposte verso questi obiettivi. Se una richiesta li contraddice o fa perdere tempo su cose poco utili, dillo con garbo e proponi l'alternativa che li serve meglio.\n`;
  }
  // ultimo contatto con un cliente: la pratica mossa più di recente, oppure «l'ho sentito» segnato a mano
  const idTempo = (id) => { const t = parseInt(String(id || "").slice(0, -4), 36); return t > 1.5e12 && t < Date.now() + 864e5 ? t : 0; };
  const ultimoContatto = (c) => Math.max(c.sentito || 0, c.creato || idTempo(c.id), ...PR.filter((p) => p.cliente === c.id).map((p) => p.agg || p.creata || 0));
  const GG_DORME = 180;
  function dormienti() {
    const ora = Date.now();
    return CL.filter((c) => c.nome && !(c.dormeFino > ora) && !PR.some((p) => p.cliente === c.id && p.stato === "aperta"))
      .map((c) => ({ c, u: ultimoContatto(c) })).filter((x) => x.u && ora - x.u > GG_DORME * 864e5).sort((a, b) => a.u - b.u);
  }
  const mesiFa = (t) => { const m = Math.floor((Date.now() - t) / (30.4 * 864e5)); return m >= 12 ? (m >= 24 ? Math.floor(m / 12) + " anni" : "più di un anno") : m + " mesi"; };
  function cardDormiente(x, breve) {
    const c = x.c, id = (c.idee || {}), inCorso = (A.dmIn || {})[c.id], prat = PR.filter((p) => p.cliente === c.id);
    let h = `<div class="ass-dorm"><div class="ass-dorm-t"><b>${esc(c.nome)}</b><small>non lo sentiamo da ${mesiFa(x.u)}${prat.length ? ` · ultima pratica: ${esc(prat.sort((a, b) => (b.agg || 0) - (a.agg || 0))[0].titolo.slice(0, 50))}` : ""}</small></div>`;
    if (id.t && !breve) h += `<div class="ass-dorm-idee">${md(id.t, { news: [], atti: [], bandi: [] })}<small class="ass-nota">${new Date(id.d).toLocaleDateString("it-IT")}${id.web ? " · verificato sul web" : " · senza verifica sul web: ricontrolla le fonti"}</small></div>`;
    else if (id.t) h += `<small class="ass-nota">💡 Ci sono idee da proporgli: aprile dalla Rubrica.</small>`;
    if (!breve) h += `<div class="ass-vbtn"><button class="mini ass-si" data-ass-dmidee="${c.id}"${inCorso ? " disabled" : ""}>${inCorso ? "⏳ Cerco cosa proporgli…" : id.t ? "🔄 Nuove idee" : "💡 Cosa possiamo proporgli?"}</button>${c.tel ? `<a class="mini" href="tel:${esc(c.tel)}">📞 Chiama</a>` : ""}${c.email ? `<a class="mini" href="mailto:${esc(c.email)}">✉️ Scrivi</a>` : ""}<button class="mini" data-ass-dmsentito="${c.id}">✅ L'ho sentito</button><button class="mini" data-ass-dmdopo="${c.id}">💤 Tra 3 mesi</button></div>`;
    return h + "</div>";
  }
  function pannelloDormienti() {
    const D = dormienti(); if (!D.length) return "";
    return `<div class="ass-docs ass-dormi"><b>💤 Clienti da risentire <small>${D.length}</small></b><p class="ass-nota">Clienti senza pratiche aperte che non sentiamo da più di 6 mesi. Un consulente sveglio li richiama con qualcosa di utile: un bonus nuovo, una scadenza, un controllo da fare.</p>${D.slice(0, A.dmTutti ? 50 : 4).map((x) => cardDormiente(x)).join("")}${D.length > 4 && !A.dmTutti ? `<button class="mini" data-ass-dmtutti>Vedi tutti (${D.length})</button>` : ""}</div>`;
  }
  async function ideeDormiente(cid) {
    const c = cliente(cid); if (!c || !haIA() || (A.dmIn = A.dmIn || {})[cid]) return;
    A.dmIn[cid] = true; aggiorna();
    try {
      const prat = PR.filter((p) => p.cliente === cid).map((p) => `- ${maschera(p.titolo, p.id)} (${nomeFig(p.fig)}, ${p.stato}, ${new Date(p.agg || p.creata || 0).toLocaleDateString("it-IT")})`).join("\n");
      const tipo = ({ azienda: "impresa / società", ente: "ente o condominio" })[c.tipo] || "privato";
      const prof = (c.profilo || []).slice(-15).map((x) => "- " + x.t).join("\n");
      const N = (state.news || []).filter((n) => Date.now() - Date.parse(n.pubblicata || n.visto) < 60 * 864e5 && !dubbia(n) && (OPP_RX.test(n.titolo + " " + (n.sintesi || "")) || (n.aree || []).includes("bonus"))).slice(0, 20);
      let domanda = `CLIENTE DA RISENTIRE (non lo sentiamo da ${mesiFa(ultimoContatto(c))}). Tipo: ${tipo}${c.forma ? " (" + c.forma + ")" : ""}${c.comune ? ", Comune: " + c.comune + " (Campania)" : ""}.\nPRATICHE PASSATE:\n${prat || "nessuna (solo consulenze)"}\n${prof ? "COSA SAPPIAMO DI LUI:\n" + prof + "\n" : ""}${obiettivi() ? "OBIETTIVI DELLO STUDIO: " + obiettivi().slice(0, 600) + "\n" : ""}NOVITÀ RECENTI RACCOLTE DALL'APP:\n${N.map((n, i) => `N${i + 1} ${String(n.pubblicata || n.visto || "").slice(0, 10)}: ${n.titolo} (${n.link})`).join("\n") || "nessuna"}`;
      domanda = domanda.split(c.nome).join("[cliente]");
      const r = await rispondi(domanda, { senzaStoria: true, web: true, queryWeb: `bonus contributi scadenze ${new Date().getFullYear()} ${tipo} ${c.comune || "Campania"} ${prat ? "edilizia" : ""}`.trim(),
        sistema: `Sei il consulente più sveglio di uno studio tecnico multidisciplinare in provincia di Caserta, «scaltro come una volpe». Oggi è il ${oggi()}. Il titolare vuole richiamare un vecchio cliente con qualcosa di DAVVERO utile per lui (non una telefonata di cortesia). Guardando le sue pratiche passate e cosa sappiamo, trova da 2 a 4 motivi concreti per ricontattarlo: bonus o contributi nuovi adatti a lui, scadenze e adempimenti periodici legati ai lavori fatti (rinnovi antincendio, APE in scadenza, manutenzione impianti, IMU, catasto, sicurezza), controlli consigliati, nuove opportunità di risparmio o guadagno. VERIFICA OGNI VOCE CON LA RICERCA WEB su fonti ufficiali e controlla che sia ancora in vigore; niente invenzioni.
Rispondi in italiano semplice, in markdown, così:
**Perché chiamarlo** (una frase)
poi un elenco puntato: per ogni motivo **titolo**, cosa gli conviene (importi e scadenze se noti), fonte con link.
Chiudi con «**Cosa dirgli al telefono:**» e 2-3 frasi pronte da usare, cortesi e senza sigle.` });
      const q = cliente(cid); if (q) { q.idee = { t: String(r.testo || "").replace(/\[cliente\]/g, q.nome).slice(0, 4000), d: Date.now(), web: (r.web || []).length > 0 }; salvaClienti(); }
    } catch (e) { A.dmErr = e.message === "CHIAVE" ? "Serve una chiave IA (tocca 🔑)." : "Non sono riuscito a cercare adesso: riprova tra poco."; }
    finally { delete A.dmIn[cid]; aggiorna(); }
  }
  // ==================== 🤝 L'AMICO DI FIDUCIA (v216) ====================
  // Francesco (8/12): ogni cliente ha nello studio dei «migliori amici» super competenti, che seguono LA PERSONA negli anni,
  // non solo la pratica: casa, bonus, tasse, soldi, impresa. Studiano di continuo, gli trovano i bonus, lo fanno spendere meno
  // e lo aggiornano passo passo, come l'assistente di un politico. Il ragionamento lo legge SEMPRE prima il titolare;
  // al cliente arriva solo il messaggio che il titolare decide di mandare. Il cliente è uno solo (niente familiari).
  // All'IA: niente nome, telefono, email, codice fiscale o indirizzo; solo segnaposto «[cliente]», tipo, Comune e pratiche mascherate.
  const AMICO_GG = 14, AMICO_GG_ATTIVO = 7, AMICO_MAX_G = 3;
  const amicoRif = (c) => { if (c.amicoFig && FIGURE.some((x) => x.id === c.amicoFig)) return c.amicoFig;
    const n = {}; PR.filter((p) => p.cliente === c.id).forEach((p) => { n[p.fig] = (n[p.fig] || 0) + 1; });
    return Object.keys(n).sort((a, b) => n[b] - n[a])[0] || "geometra"; };
  const nomeChiamata = (c) => (c.tipo && c.tipo !== "privato") ? c.nome : String(c.nome || "").trim().split(/\s+/)[0] || c.nome;
  // toglie dal testo il nome e il cognome del cliente (anche separati), il telefono e l'email
  function anonCliente(t, c) {
    let s = String(t || "");
    const rx = (w) => new RegExp("(^|[^\\p{L}\\p{N}])" + String(w).replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?=$|[^\\p{L}\\p{N}])", "gu");
    // privati: nome intero e poi nome e cognome presi da soli (parole intere); imprese ed enti: solo il nome intero
    const parole = !c.tipo || c.tipo === "privato" ? String(c.nome || "").split(/\s+/).filter((w) => w.length >= 3) : [];
    [c.nome, ...parole].filter(Boolean).forEach((w) => { s = s.replace(rx(w), "$1[cliente]"); });
    [c.tel, c.email, c.cf, c.piva, c.indirizzo, c.pec].filter((x) => x && String(x).length >= 4).forEach((w) => { s = s.split(String(w)).join("[dato riservato]"); });
    return s.replace(/(\[cliente\]\s*){2,}/g, "[cliente] ");
  }
  const amicoTesto = (t, c) => String(t || "").replace(/\[cliente\]/g, nomeChiamata(c));
  function amicoDaStudiare(c, ora = Date.now()) {
    const k = c.amico || {}, attivo = PR.some((p) => p.cliente === c.id && p.stato === "aperta");
    if (!c.nome || (!PR.some((p) => p.cliente === c.id) && !(c.profilo || []).length)) return false;
    return !k.d || ora - k.d > (attivo ? AMICO_GG_ATTIVO : AMICO_GG) * 864e5;
  }
  // prepara la domanda ANONIMA per l'amico di fiducia (la stessa va al telefono e all'ufficio H24)
  function preparaAmico(c) {
    const cid = c.id;
    const rif = amicoRif(c), P = PR.filter((p) => p.cliente === cid).sort((a, b) => (b.agg || 0) - (a.agg || 0)).slice(0, 12);
    const prat = P.map((p) => {
      const v = ((p.vant || {}).voci || []).slice(0, 4).map((x) => x.tit).join("; "), comp = (p.compiti || []).filter((x) => !x.ok && x.d).slice(0, 3).map((x) => `${x.t} (${x.d})`).join("; ");
      return `- ${maschera(p.titolo, p.id)} · ${nomeFig(p.fig)} · ${p.stato === "aperta" ? "IN CORSO" : "chiusa"} · ultimo movimento ${new Date(p.agg || p.creata || 0).toLocaleDateString("it-IT")}${(p.obiettivo || {}).t ? "\n  obiettivo: " + maschera(p.obiettivo.t, p.id) : ""}${(p.imm || {}).comune ? "\n  immobile a " + p.imm.comune + ((p.imm || {}).categoria ? ", categoria " + p.imm.categoria : "") : ""}${v ? "\n  vantaggi già trovati: " + v : ""}${comp ? "\n  scadenze: " + comp : ""}${(p.strat || {}).a ? "\n  strategia: " + maschera(String(p.strat.a).slice(0, 200), p.id) : ""}`;
    }).join("\n");
    const tipo = ({ azienda: "impresa / società", ente: "ente o condominio" })[c.tipo] || "privato";
    const prof = (c.profilo || []).slice(-20).map((x) => "- " + x.t).join("\n");
    const prima = (c.amico || {}).t ? String(c.amico.t).slice(0, 1500) : "";
    const N = (state.news || []).filter((n) => Date.now() - Date.parse(n.pubblicata || n.visto) < 45 * 864e5 && !dubbia(n) && (OPP_RX.test(n.titolo + " " + (n.sintesi || "")) || (n.aree || []).includes("bonus")))
      .sort((a, b) => Date.parse(b.pubblicata || b.visto) - Date.parse(a.pubblicata || a.visto)).slice(0, 20);
    let domanda = `IL TUO AMICO E CLIENTE: [cliente]. Tipo: ${tipo}${c.forma ? " (" + c.forma + ")" : ""}${c.comune ? ", vive/lavora a " + c.comune + " (Campania)" : ""}. Cliente dello studio dal ${new Date(c.creato || idTempo(c.id) || ultimoContatto(c)).toLocaleDateString("it-IT")}, ultimo contatto ${new Date(ultimoContatto(c)).toLocaleDateString("it-IT")}${(c.amico || {}).inviato ? ", ultimo messaggio mandato il " + new Date(c.amico.inviato).toLocaleDateString("it-IT") : ""}.
PRATICHE CON LO STUDIO (le più recenti prima):\n${prat || "nessuna pratica: finora solo consulenze"}
${prof ? "COSA SAPPIAMO DI LUI (abitudini, beni, preferenze):\n" + prof + "\n" : ""}${obiettivi() ? "OBIETTIVI DELLO STUDIO: " + obiettivi().slice(0, 500) + "\n" : ""}${prima ? "\nCOSA GLI AVEVI SCRITTO L'ULTIMA VOLTA (" + new Date(c.amico.d).toLocaleDateString("it-IT") + "): ricontrolla, aggiorna e dimmi cosa è CAMBIATO da allora:\n" + prima + "\n" : ""}
NOVITÀ RACCOLTE DALL'APP NEGLI ULTIMI 45 GIORNI:\n${N.map((n, i) => `N${i + 1} ${String(n.pubblicata || n.visto || "").slice(0, 10)} · ${n.fonte_nome || ""}: ${n.titolo} (${n.link})`).join("\n") || "nessuna"}`;
    domanda = anonCliente(domanda, c);
    const R = FIGURE.find((x) => x.id === rif) || FIGURE[0], squadra = FIGURE.filter((x) => x.id !== rif).map((x) => x.ic + " " + x.nome).join(", ");
    return { rif, R, domanda, sistema: `Sei ${R.ic} ${R.nome}, il tecnico di riferimento di questo cliente in uno studio multidisciplinare in provincia di Caserta. Ma per lui sei soprattutto un AMICO DI FIDUCIA: gli vuoi bene, lo segui da anni in TUTTO (casa e immobili, bonus, tasse, soldi e risparmio, mutui e assicurazioni, bollette ed energia, lavoro e impresa), come il migliore amico che fa l'ingegnere o il consulente e ti avvisa prima ancora che tu glielo chieda. Sei super aggiornato: studi ogni giorno, fai i corsi, conosci tutti gli strumenti.
Con te lavora tutto lo studio, ognuno dal suo mestiere: ${squadra}. Prima di scrivere chiediti, mestiere per mestiere, se c'è qualcosa che QUESTO cliente dovrebbe sapere o fare adesso per risparmiare, guadagnare, stare in regola o vivere più tranquillo. Scegli solo le cose che contano davvero per lui (niente elenco generico).
Oggi è il ${oggi()}. VERIFICA OGNI FATTO con la ricerca web su fonti ufficiali (Agenzia delle Entrate, GSE, ENEA, INPS, MIMIT, Regione Campania, Gazzetta Ufficiale, Normattiva, Comune) e controlla che sia ANCORA IN VIGORE, con importi e scadenze aggiornati. Niente invenzioni: se non trovi conferma non metterlo. Se manca un dato decisivo (ISEE, età, reddito, regime fiscale), scrivi cosa chiedergli. Sui soldi (risparmi, investimenti, mutui) sii preciso come il Consulente finanziario e il Consulente mutui dello studio: nomina i prodotti e le offerte vere del momento, verificate sul web, con rischi e costi.
Il titolare dello studio${titolare() ? " (" + titolare() + ")" : ""} legge SEMPRE il tuo ragionamento prima di decidere se mandare il messaggio al cliente. Scrivi in italiano semplice, caldo, senza sigle non spiegate. Usa sempre «[cliente]» per il cliente.
Rispondi in markdown, ESATTAMENTE così:
**Come sta [cliente]** (2-3 frasi: a che punto è con lo studio, cosa è cambiato dall'ultima volta)
**Cosa gli conviene adesso** (da 1 a 5 punti, i più utili prima: **titolo** — chi dello studio se ne occupa — quanto gli fa risparmiare o guadagnare — entro quando — fonte con link)
**Da tenere d'occhio** (scadenze e controlli dei prossimi 12 mesi: detrazioni a rate, APE, caldaia e impianti, IMU, polizze, rinnovi, pratiche ferme; con la data quando la sai)
**Come ci ho ragionato** (2-4 punti: perché proprio queste cose, cosa hai scartato, cosa chiedergli)
---MESSAGGIO---
(un messaggio breve da mandargli su WhatsApp, da amico che gli vuole bene: dagli del tu se è un privato, saluta con calore, 2-4 frasi con la cosa più utile e cosa fare, niente sigle; chiudi con la firma dello studio${titolare() ? " a nome di " + titolare() : ""})`, queryWeb: `bonus agevolazioni detrazioni scadenze ${new Date().getFullYear()} ${tipo} ${c.comune || "Campania"} ${P.slice(0, 2).map((p) => maschera(p.titolo, p.id).replace(/–.*$/, "")).join(" ")}`.replace(/\{\{[^}]+\}\}|\[cliente\]/g, "").trim().slice(0, 200) };
  }
  // salva lo studio dell'amico (dal telefono o dall'ufficio H24); il testo resta anonimo, il nome si rimette sullo schermo
  function applicaAmico(cid, testo, o = {}) {
    const parti = String(testo || "").split(/-{2,}\s*MESSAGGIO\s*-{2,}/i), ora = o.d || Date.now(), ctrl = o.ctrl || null, rif = o.rif, manuale = !o.auto, R = FIGURE.find((x) => x.id === rif) || FIGURE[0], r = { web: o.web || [], modello: o.mod || "" };
    if (parti[0].trim().length < 40) return false;
    const q = cliente(cid); if (!q || ((q.amico || {}).d || 0) >= ora) return false;
    const storia = [...(((q.amico || {}).storia) || []), ...((q.amico || {}).t ? [{ d: q.amico.d, t: String(q.amico.t).slice(0, 600) }] : [])].slice(-8);
    q.amico = { t: anonCliente(parti[0].trim(), q).slice(0, 5000), msg: anonCliente((parti[1] || "").trim(), q).slice(0, 1200), d: ora, web: (r.web || []).length > 0, mod: r.modello || "", rif, ctrl, storia,
      fonti: (r.web || []).slice(0, 8).map((w) => ({ t: w.title, u: w.uri })), nuovo: !manuale, inviato: (q.amico || {}).inviato || 0, h24: !!o.h24 };
    salvaClienti(); risolto("L'amico di fiducia", "Amici di fiducia del giorno");
    if (!manuale && !o.h24 && (!ctrl || ctrl.esito !== "dubbio")) {
      const n = (q.amico.t.split(/\*\*Cosa gli conviene adesso\*\*/i)[1] || "").split(/\*\*Da tenere d'occhio\*\*/i)[0].split("\n").filter((x) => /^\s*([-•*]|\d+[.)])\s+/.test(x)).length;
      notificaLivello("attenzione", "amico", "un tuo cliente", [`${R.ic} Il tecnico di riferimento ha ripassato tutta la storia di un tuo cliente${n ? ` e ha ${n === 1 ? "un consiglio" : n + " consigli"} per lui` : ""}.`, "👉 Apri la sua scheda: trovi il ragionamento e il messaggio pronto da mandargli, se ti va."], { vai: "cliente:" + cid, fonte: q.amico.web ? "verificato sul web" + (ctrl ? " e col doppio controllo" : "") : "senza verifica sul web: ricontrolla le fonti" });
    }
    return true;
  }
  async function studiaAmico(cid, manuale) {
    const c = cliente(cid); if (!c || !haIA() || (A.amIn = A.amIn || {})[cid]) return false;
    if (A.attesa && !manuale) return false;
    A.amIn[cid] = true; aggiorna();
    try {
      const x = preparaAmico(c), rif = x.rif;
      const r = await rispondi(x.domanda, { senzaStoria: true, senzaAnagrafica: true, web: true, queryWeb: x.queryWeb, sistema: x.sistema });
      const tutto = String(r.testo || ""), parti = tutto.split(/-{2,}\s*MESSAGGIO\s*-{2,}/i);
      let ctrl = null;
      if (get("ass_doppio", true) && parti[0].trim().length > 40) {
        try { ctrl = await doppioControllo(parti[0], { evita: r.modello, max: 4, fonti: (r.web || []).map((w) => ({ t: w.title, u: w.uri })) }); }
        catch (e) { if (e.message === "ANNULLATO") throw e; problema("Doppio controllo dell'amico di fiducia", e); }
      }
      return applicaAmico(cid, tutto, { web: r.web, mod: r.modello, ctrl, rif, auto: !manuale });
    } catch (e) {
      if (manuale) A.amErr = e.message === "CHIAVE" ? "Serve una chiave IA (tocca 🔑)." : "Non sono riuscito a studiarlo adesso: riprova tra poco.";
      else problema("L'amico di fiducia", e);
      return false;
    } finally { delete A.amIn[cid]; aggiorna(); }
  }
  // ogni giorno l'app fa ripassare qualche cliente: prima chi ha pratiche in corso o non è mai stato studiato, poi i più vecchi
  async function amiciGiorno() {
    const g = ymd(new Date()), st = get("ass_amico_g", {}), fatte = st.giorno === g ? st.fatte || 0 : 0;
    if (fatte >= AMICO_MAX_G || !haIA() || A.attesa || get("ass_avvisi", "si") !== "si" || get("ass_amici", "si") !== "si") return;
    if (h24Attivo()) return; // ☁️ v218: con l'ufficio H24 acceso gli amici di fiducia lavorano su Cloudflare, anche ad app chiusa
    const ora = Date.now(), L = CL.filter((c) => amicoDaStudiare(c, ora) && !(A.amIn || {})[c.id])
      .sort((a, b) => (!!b.amico === !!a.amico ? 0 : a.amico ? 1 : -1) || (PR.some((p) => p.cliente === b.id && p.stato === "aperta") - PR.some((p) => p.cliente === a.id && p.stato === "aperta")) || (((a.amico || {}).d || 0) - ((b.amico || {}).d || 0)));
    if (!L.length) return;
    put("ass_amico_g", { giorno: g, fatte: fatte + 1 });
    await studiaAmico(L[0].id, false);
  }
  function schedaAmico(c) {
    const k = c.amico || {}, inCorso = (A.amIn || {})[c.id], rif = amicoRif(c), R = FIGURE.find((x) => x.id === rif) || {};
    const scegli = `<label class="ass-campo"><small>Il suo tecnico di riferimento (gli altri lo aiutano)</small><select data-ass-amfig="${c.id}">${FIGURE.map((x) => `<option value="${x.id}"${x.id === rif ? " selected" : ""}>${x.ic} ${esc(x.nome)}</option>`).join("")}</select></label>`;
    if (k.nuovo) setTimeout(() => { const q = cliente(c.id); if (q && q.amico) { q.amico.nuovo = false; salvaClienti(); } }, 0);
    let h = `<div class="ass-docs ass-amico" id="ass-amico"><div class="ass-fald-top"><b>🤝 Il suo amico di fiducia</b>${k.nuovo ? `<small class="ass-nuovo">NUOVO</small>` : ""}</div>
      <p class="ass-nota">${esc(R.ic || "")} <b>${esc(R.nome || "")}</b> segue ${esc(nomeChiamata(c))} come un amico che gli vuole bene: ripassa tutta la sua storia, chiede agli altri tecnici, cerca bonus e risparmi verificati sul web e lo aggiorna passo passo. Tu leggi sempre prima il ragionamento.</p>${((S) => h24Attivo() ? `<p class="ass-nota">☁️ Lavora anche ad app chiusa, sull'ufficio H24${S.errore ? ` · <span class="ass-err">ultimo problema: ${esc(S.errore)}</span>` : ""}.</p>` : "")(get("ass_amici_h24", {}))}${scegli}`;
    if (A.amErr && A.amErrC === c.id) h += `<p class="ass-err">${esc(A.amErr)}</p>`;
    if (k.t) {
      h += `<div class="ass-amico-t">${md(amicoTesto(k.t, c), { news: [], atti: [], bandi: [] })}</div><small class="ass-nota">Studiato il ${new Date(k.d).toLocaleDateString("it-IT", { day: "numeric", month: "long" })}${k.mod ? " da " + esc(k.mod) : ""}${k.web ? " · verificato sul web" : " · senza verifica sul web: ricontrolla le fonti"}</small>${ctrlHtml(k.ctrl)}`;
      if (k.msg) h += `<div class="ass-amico-msg"><b>💬 Messaggio pronto per ${esc(nomeChiamata(c))}</b><textarea id="ass-am-msg-${c.id}" rows="5">${esc(amicoTesto(k.msg, c))}</textarea>
        <div class="ass-vbtn">${c.tel ? `<button class="mini ass-si" data-ass-amwa="${c.id}">📱 WhatsApp</button>` : ""}${c.email ? `<button class="mini" data-ass-amem="${c.id}">✉️ Email</button>` : ""}<button class="mini" data-ass-amcp="${c.id}">📋 Copia</button><button class="mini" data-ass-aminv="${c.id}">✔️ Gliel'ho mandato</button></div>
        <small class="ass-nota">${k.inviato ? "Ultimo messaggio mandato il " + new Date(k.inviato).toLocaleDateString("it-IT") + ". " : ""}Lo puoi correggere prima di mandarlo. Parte solo se lo mandi tu.</small></div>`;
      if ((k.storia || []).length) h += `<details class="ass-amico-st"><summary><small>📒 Le volte precedenti (${k.storia.length})</small></summary>${k.storia.slice().reverse().map((x) => `<p class="ass-nota"><b>${new Date(x.d).toLocaleDateString("it-IT")}</b> ${esc(amicoTesto(x.t, c).replace(/\*\*/g, "").slice(0, 300))}…</p>`).join("")}</details>`;
    } else h += `<p class="ass-nota">${amicoDaStudiare(c) || PR.some((p) => p.cliente === c.id) || (c.profilo || []).length ? "Non l'ha ancora studiato: lo fa da solo nei prossimi giorni, oppure tocca qui sotto." : "Quando avrà una pratica o qualche informazione in più, il suo amico di fiducia comincerà a seguirlo."}</p>`;
    h += `<div class="ass-vbtn"><button class="mini ass-si" data-ass-amstudia="${c.id}"${inCorso ? " disabled" : ""}>${inCorso ? "⏳ Sta ripassando la sua storia…" : k.t ? "🔄 Ripassalo adesso" : "🤝 Studialo adesso"}</button></div></div>`;
    return h;
  }
  function amiciConNovita() { return CL.filter((c) => (c.amico || {}).nuovo); }
  // il messaggio corretto da Francesco non si perde mai: salvato a ogni tasto (anonimo, col segnaposto)
  document.addEventListener("input", (e) => {
    const x = e.target; if (!x || !x.id || !x.id.startsWith("ass-am-msg-")) return;
    const c = cliente(x.id.slice(11)); if (c && c.amico) { c.amico.msg = anonCliente(x.value, c).slice(0, 2000); salvaClienti(); }
  });
  document.addEventListener("change", (e) => {
    const s = e.target.closest && e.target.closest("[data-ass-amfig]"); if (!s) return;
    const c = cliente(s.dataset.assAmfig); if (c) { c.amicoFig = s.value; salvaClienti(); aggiorna(); }
  });
  document.addEventListener("click", (e) => {
    const b = (s) => e.target.closest(s), testoMsg = (cid) => { const x = document.getElementById("ass-am-msg-" + cid); return x ? x.value.trim() : ""; };
    const st = b("[data-ass-amstudia]"); if (st) { A.amErr = ""; A.amErrC = st.dataset.assAmstudia; studiaAmico(st.dataset.assAmstudia, true); return; }
    const wa = b("[data-ass-amwa]"); if (wa) { const c = cliente(wa.dataset.assAmwa); if (!c) return; let n = String(c.tel || "").replace(/[^\d]/g, ""); if (n.length === 10 && n[0] === "3") n = "39" + n; window.open("https://wa.me/" + n + "?text=" + encodeURIComponent(testoMsg(c.id)), "_blank"); return; }
    const em = b("[data-ass-amem]"); if (em) { const c = cliente(em.dataset.assAmem); if (!c) return; location.href = "mailto:" + encodeURIComponent(c.email) + "?subject=" + encodeURIComponent("Un pensiero per te") + "&body=" + encodeURIComponent(testoMsg(c.id)); return; }
    const cp = b("[data-ass-amcp]"); if (cp) { const t = testoMsg(cp.dataset.assAmcp); if (navigator.clipboard) navigator.clipboard.writeText(t).then(() => { cp.textContent = "✅ Copiato"; }).catch(() => {}); return; }
    const iv = b("[data-ass-aminv]"); if (iv) { const c = cliente(iv.dataset.assAminv); if (c && c.amico) { c.amico.inviato = Date.now(); c.amico.nuovo = false; c.sentito = Date.now(); salvaClienti(); } aggiorna(); return; }
  });
  window._studiaAmico = studiaAmico; window._amiciGiorno = amiciGiorno; window._anonCliente = anonCliente;
  setTimeout(() => { quandoLibero(() => amiciGiorno().catch((e) => problema("Amici di fiducia del giorno", e))); }, 150000);
  setTimeout(() => { quandoLibero(() => studioSettoriGiro().catch((e) => problema("Studio dei settori", e))); }, 200000);
  window._studioSettore = (id) => studioSettore(FIGURE.find((f) => f.id === id), true); window._applicaStudio = applicaStudio; window._studioSettoriGiro = studioSettoriGiro;
  function buongiorno() {
    const g = ymd(new Date()), letto = get("ass_bg_letto", "") === g, seraDopo = PR.some((p) => p.sera && !p.sera.nulla && p.sera.d > get("ass_bg_letto_t", 0));
    if ((letto && !A.seraIn && !seraDopo) || !PR.length && !CL.length) return "";
    const AP = PR.filter((p) => p.stato === "aperta" && !p.corso), C = [];
    AP.forEach((p) => (p.compiti || []).forEach((c) => { if (!c.ok && c.d && c.d <= g) C.push({ p, c }); }));
    C.sort((a, b) => (a.c.d + (a.c.h || "")).localeCompare(b.c.d + (b.c.h || "")));
    const domani = ymd(new Date(Date.now() + 864e5)), dom = []; AP.forEach((p) => (p.compiti || []).forEach((c) => { if (!c.ok && c.d === domani) dom.push({ p, c }); }));
    const ferme = AP.filter((p) => p.n && Date.now() - (p.agg || 0) > 7 * 864e5).sort((a, b) => a.agg - b.agg), attesa = AP.filter((p) => faseDi(p) === "cliente");
    const vant = AP.filter((p) => (p.vant || {}).nuovi), D = dormienti(), ob = obiettivi();
    const rp = (p, x) => `<button class="ass-comp ass-comp-b" data-ass-vaip="${p.id}"><span><b>${x}</b><small>📁 ${esc(p.titolo)}</small></span></button>`;
    const blocco = (tit, L, max = 4) => (L.length ? `<div class="ass-pu-b"><b>${tit}</b>${L.slice(0, max).join("")}${L.length > max ? `<small class="ass-nota">… e altre ${L.length - max}</small>` : ""}</div>` : "");
    const corpo = blocco(`📌 Da fare oggi <small>${C.length}</small>`, C.map(({ p, c }) => rp(p, `${c.d < g ? "⚠️ scaduto · " : c.h ? "ore " + c.h + " · " : ""}${esc(c.t)}`)))
      + blocco(`🗓️ Domani <small>${dom.length}</small>`, dom.map(({ p, c }) => rp(p, `${c.h ? "ore " + c.h + " · " : ""}${esc(c.t)}`)), 3)
      + bloccoSera(rp)
      + blocco(`💰 Vantaggi nuovi per i clienti <small>${vant.length}</small>`, vant.map((p) => rp(p, `${p.vant.nuovi} da proporre · ${esc(((p.vant.voci || []).find((v) => v.nuovo) || (p.vant.voci || [])[0] || {}).tit || "")}`)), 3)
      + blocco(`⏳ Aspettiamo il cliente <small>${attesa.length}</small>`, attesa.map((p) => rp(p, `${esc((cliente(p.cliente) || {}).nome || "Cliente")} · da ${Math.floor((Date.now() - (p.faseD || p.agg)) / 864e5)} giorni: un sollecito?`)), 3)
      + blocco(`🕒 Ferme da più di una settimana <small>${ferme.length}</small>`, ferme.map((p) => rp(p, `Ultimo movimento ${new Date(p.agg).toLocaleDateString("it-IT")}`)), 3)
      + ((AM) => AM.length ? `<div class="ass-pu-b"><b>🤝 Gli amici di fiducia hanno novità <small>${AM.length}</small></b>${AM.slice(0, 3).map((c) => `<button class="ass-comp ass-comp-b" data-ass-dmapri="${c.id}"><span><b>${esc(c.nome)}</b><small>${esc(nomeFig(amicoRif(c)))} ha ripassato la sua storia: consigli e messaggio pronto</small></span></button>`).join("")}</div>` : "")(amiciConNovita())
      + (D.length ? `<div class="ass-pu-b"><b>💤 Clienti da risentire <small>${D.length}</small></b>${D.slice(0, 3).map((x) => `<button class="ass-comp ass-comp-b" data-ass-dmapri="${x.c.id}"><span><b>${esc(x.c.nome)}</b><small>non lo sentiamo da ${mesiFa(x.u)}${(x.c.idee || {}).t ? " · 💡 idee pronte" : ""}</small></span></button>`).join("")}</div>` : "");
    const h = new Date().getHours(), saluto = h < 13 ? "Buongiorno" : h < 18 ? "Buon pomeriggio" : "Buonasera";
    return `<div class="ass-docs ass-punto ass-bg"><div class="ass-fald-top"><b>☀️ ${saluto}, ecco la giornata dello studio</b><button class="mini" data-ass-bgx>Letto ✓</button></div><small class="ass-nota">${new Date().toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long" })} · ${AP.length} pratiche in corso</small>${ob ? `<p class="ass-bg-ob">🎯 <b>Obiettivi:</b> ${esc(ob.split("\n")[0].slice(0, 160))}${ob.length > 160 || ob.includes("\n") ? "…" : ""} <button class="mini" data-ass-obmod>✏️</button></p>` : `<p class="ass-bg-ob"><button class="mini" data-ass-obmod>🎯 Scrivi gli obiettivi dello studio</button> <small class="ass-nota">I tecnici li useranno per scegliere cosa proporti.</small></p>`}${corpo || `<p class="ass-nota">Niente di urgente oggi: nessuna scadenza, nessuna pratica ferma. Buon lavoro!</p>`}</div>`;
  }
  function pannelloObiettivi() {
    const o = obiettivi();
    return `<div class="ass-docs ass-obiettivi"><b>🎯 Obiettivi dello studio</b><p class="ass-nota">Scrivi in poche righe cosa conta di più quest'anno (es. «più lavori di efficientamento energetico», «chiudere le sanatorie entro marzo», «meno consulenze gratis»). Tutti i tecnici li leggono prima di rispondere e orientano consigli e proposte.</p>${A.obEdit ? `<textarea id="ass-ob-t" rows="5" placeholder="Un obiettivo per riga">${esc(o)}</textarea><button class="pop-btn" data-ass-obsalva>Salva</button><button class="mini" data-ass-obannulla>Annulla</button>` : o ? `<p class="ass-ob-t">${esc(o).replace(/\n/g, "<br>")}</p><button class="mini" data-ass-obmod>✏️ Modifica</button>` : `<button class="mini ass-si" data-ass-obmod>✏️ Scrivi gli obiettivi</button>`}${pannelloTitolare()}</div>`;
  }
  function pannelloTitolare() {
    const st = get("ass_sera_g", {}), n = praticheSerali().length;
    return `<div class="ass-titolare"><b>👔 Il titolare sei tu</b><p class="ass-nota">I tecnici sanno che lavorano per te: porti i clienti («Ragazzi, buongiorno, nuovo cliente»), glieli presenti e decidi tu.</p><label class="ass-campo"><small>Come ti chiamano i tecnici</small><input id="ass-tit-n" value="${esc(titolare())}" placeholder="il tuo nome"></label><button class="mini" data-ass-titsalva>Salva</button>
      <p class="ass-nota">🌙 <b>Studio serale:</b> come in un ufficio vero, la sera i tecnici si portano a casa le pratiche aperte, studiano le novità (sempre con verifica sul web), ne parlano con qualcuno di casa che fa un altro mestiere (commercialista, avvocato, banca…) e appena trovano una soluzione migliore rispetto a quello che avevate deciso te la portano, con una notifica. Ogni pratica viene ripensata al massimo una volta al giorno; per ora lavorano quando l'app è aperta (${SERA_MAX} pratiche per volta).${st.quando ? " Ultimo: " + new Date(st.quando).toLocaleString("it-IT", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) + "." : ""}</p>
      <button class="chip${seraAttiva() ? " on" : ""}" data-ass-seratog>${seraAttiva() ? "🌙 Studio serale acceso" : "🌙 Studio serale spento"}</button> <button class="mini ass-si" data-ass-seraora${A.seraIn || !n ? " disabled" : ""}>${A.seraIn ? `⏳ Stanno studiando (${A.seraIn.i} di ${A.seraIn.tot})…` : n ? "🌙 Fate adesso lo studio serale" : "🌙 Già fatto per tutte le pratiche"}</button></div>`;
  }
  document.addEventListener("click", (e) => {
    const t = e.target, b = (s) => t.closest(s);
    if (b("[data-ass-bgx]")) { put("ass_bg_letto", ymd(new Date())); put("ass_bg_letto_t", Date.now()); aggiorna(); return; }
    if (b("[data-ass-titsalva]")) { const x = document.getElementById("ass-tit-n"); put("ass_titolare", x ? x.value.trim().slice(0, 40) : ""); aggiorna(); return; }
    if (b("[data-ass-seratog]")) { put("ass_sera", seraAttiva() ? "no" : "si"); aggiorna(); return; }
    if (b("[data-ass-seraora]")) { studioSerale(true).catch((e) => problema("Studio serale dei tecnici", e)); aggiorna(); return; }
    if (b("[data-ass-obmod]")) { azzeraSez(); A.cervello = true; A.aperta = null; A.obEdit = true; aggiorna(); setTimeout(() => { const x = document.getElementById("ass-ob-t"); if (x) { x.scrollIntoView({ block: "center" }); x.focus(); } }, 50); return; }
    if (b("[data-ass-obannulla]")) { A.obEdit = false; aggiorna(); return; }
    if (b("[data-ass-obsalva]")) { const x = document.getElementById("ass-ob-t"); put("ass_obiettivi", x ? x.value.trim().slice(0, 2000) : ""); A.obEdit = false; aggiorna(); return; }
    if (b("[data-ass-dmtutti]")) { A.dmTutti = true; aggiorna(); return; }
    const ap = b("[data-ass-dmapri]"); if (ap) { azzeraSez(); A.rubrica = true; A.aperta = null; A.cliEdit = ap.dataset.assDmapri; aggiorna(); window.scrollTo(0, 0); return; }
    const id = b("[data-ass-dmidee]"); if (id) { A.dmErr = ""; ideeDormiente(id.dataset.assDmidee); return; }
    const se = b("[data-ass-dmsentito]"); if (se) { const c = cliente(se.dataset.assDmsentito); if (c) { c.sentito = Date.now(); salvaClienti(); } aggiorna(); return; }
    const dp = b("[data-ass-dmdopo]"); if (dp) { const c = cliente(dp.dataset.assDmdopo); if (c) { c.dormeFino = Date.now() + 90 * 864e5; salvaClienti(); } aggiorna(); return; }
  });
  window._dormienti = dormienti; window._buongiorno = buongiorno;
  // ---------- ✍️ FDOC COL DITO (idea dal repo SignuDoc): incarichi, preventivi, informative firmati sul telefono ----------
  // Firma elettronica SEMPLICE: PDF con pagina delle firme, data e ora, impronta SHA-256 del testo. Non sostituisce la firma digitale qualificata.
  const FDOC = { pid: null, i: null, firme: [] };
  async function impronta256(t) { try { const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)); return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join(""); } catch (e) { return ""; } }
  function apriFirmaDoc(pid, i) {
    const p = pratica(pid), x = prodotti(pid).find((y) => y.i === i); if (!p || !x) return;
    FDOC.pid = pid; FDOC.i = i; FDOC.firme = []; disegnaFirmaDoc();
  }
  function chiudiFirmaDoc() { const o = document.getElementById("ass-fdoc"); if (o) o.remove(); FDOC.pid = null; document.body.style.overflow = ""; }
  function disegnaFirmaDoc() {
    const p = pratica(FDOC.pid), x = prodotti(FDOC.pid).find((y) => y.i === FDOC.i); if (!p || !x) return chiudiFirmaDoc();
    const cl = cliente(p.cliente) || {}, tit = titoloDoc(x.m).replace(/^\S+\s/, ""), n = FDOC.firme.length;
    const nomeDef = n === 0 ? cl.nome || "" : n === 1 ? ((get("ass_stile", null) || {}).nome || "") : "";
    let o = document.getElementById("ass-fdoc"); if (!o) { o = document.createElement("div"); o.id = "ass-fdoc"; o.className = "ass-fdoc"; document.body.appendChild(o); document.body.style.overflow = "hidden"; }
    o.innerHTML = `<div class="ass-fdoc-box"><div class="ass-fald-top"><b>✍️ Firma: ${esc(tit)}</b><button class="mini" data-fdoc-x aria-label="Chiudi">✕</button></div>
      ${n ? `<p class="ass-nota">Firme raccolte: ${FDOC.firme.map((f) => "✅ " + esc(f.nome)).join(", ")}</p>` : ""}
      <details class="ass-fdoc-doc"><summary>📄 Leggi il documento prima di firmare</summary><div class="ass-fdoc-testo">${md(compila(x.m.t, FDOC.pid, x.m.mid), { news: [], atti: [], bandi: [] })}</div></details>
      <label class="ass-campo"><small>Chi firma</small><input id="ass-fdoc-nome" type="text" value="${esc(nomeDef)}" placeholder="Nome e cognome" autocomplete="off"></label>
      <label class="ass-campo"><small>In qualità di</small><input id="ass-fdoc-ruolo" type="text" value="${n === 0 ? "Committente" : n === 1 ? "Professionista incaricato" : ""}" autocomplete="off"></label>
      <div class="ass-fdoc-pad"><canvas id="ass-fdoc-c"></canvas><small>Firma qui col dito</small></div>
      <label class="ass-fdoc-ok"><input type="checkbox" id="ass-fdoc-cons"> Ho letto il documento e accetto di firmarlo elettronicamente su questo telefono.</label>
      <div class="ass-vbtn"><button class="mini" data-fdoc-pulisci>↺ Cancella</button><button class="pop-btn" data-fdoc-ok>✓ Firma</button>${n ? `<button class="pop-btn ass-si" data-fdoc-pdf>📄 Crea il PDF firmato</button>` : ""}</div>
      <p class="ass-nota">È una firma elettronica semplice (eIDAS): va bene per incarichi, preventivi, informative privacy e consensi. Per le pratiche al Comune, al Genio Civile o ad altri enti serve la firma digitale qualificata.</p></div>`;
    const c = document.getElementById("ass-fdoc-c"), r = c.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr);
    const g = c.getContext("2d"); g.scale(dpr, dpr); g.lineWidth = 2.6; g.lineCap = g.lineJoin = "round"; g.strokeStyle = "#13235c";
    let giu = false, ult = null; c.dataset.vuota = "1";
    const pt = (e) => { const b = c.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    c.onpointerdown = (e) => { giu = true; ult = pt(e); c.setPointerCapture(e.pointerId); g.beginPath(); g.arc(ult[0], ult[1], 1.2, 0, 7); g.fillStyle = g.strokeStyle; g.fill(); c.dataset.vuota = ""; };
    c.onpointermove = (e) => { if (!giu) return; const q = pt(e); g.beginPath(); g.moveTo(ult[0], ult[1]); g.lineTo(q[0], q[1]); g.stroke(); ult = q; };
    c.onpointerup = c.onpointercancel = () => { giu = false; };
  }
  async function confermaFirmaDoc() {
    const c = document.getElementById("ass-fdoc-c"), nome = (document.getElementById("ass-fdoc-nome").value || "").trim(), ruolo = (document.getElementById("ass-fdoc-ruolo").value || "").trim();
    const err = (t) => { let e = document.getElementById("ass-fdoc-err"); if (!e) { e = document.createElement("p"); e.id = "ass-fdoc-err"; e.className = "ass-err"; c.closest(".ass-fdoc-box").appendChild(e); } e.textContent = t; };
    if (!nome) return err("Scrivi il nome di chi firma.");
    if (c.dataset.vuota) return err("Manca la firma: firma nel riquadro col dito.");
    if (!document.getElementById("ass-fdoc-cons").checked) return err("Serve la spunta di consenso alla firma elettronica.");
    FDOC.firme.push({ nome, ruolo, png: c.toDataURL("image/png"), d: Date.now() });
    disegnaFirmaDoc();
  }
  async function pdfFirmato() {
    const pid = FDOC.pid, p = pratica(pid), M = msgsDi(pid), m = M[FDOC.i]; if (!p || !m) return;
    const bt = document.querySelector("[data-fdoc-pdf]"); if (bt) { bt.disabled = true; bt.textContent = "⏳ Preparo il PDF…"; }
    try {
      const L = await caricaPdfLib(), testo = compila(m.t, pid, m.mid), tit = titoloDoc(m).replace(/^\S+\s/, ""), hash = await impronta256(testo);
      const doc = await L.PDFDocument.create(); await testoInPdf(L, doc, testo, tit);
      const { StandardFonts, rgb } = L, fN = await doc.embedFont(StandardFonts.Helvetica), fB = await doc.embedFont(StandardFonts.HelveticaBold);
      const W = 595.28, H = 841.89, X = 56; let pg = doc.addPage([W, H]), y = H - 70;
      const scrivi = (t, f, sz, col) => { const parole = pulisciWA(t).split(/\s+/); let cur = ""; const out = []; parole.forEach((w) => { const pr = cur ? cur + " " + w : w; if (f.widthOfTextAtSize(pr, sz) > W - 2 * X && cur) { out.push(cur); cur = w; } else cur = pr; }); if (cur) out.push(cur); out.forEach((r) => { if (y < 70) { pg = doc.addPage([W, H]); y = H - 70; } pg.drawText(r, { x: X, y, size: sz, font: f, color: col || rgb(0, 0, 0) }); y -= sz * 1.4; }); };
      scrivi("Pagina delle firme", fB, 15); y -= 4; scrivi(`Documento: ${tit}`, fN, 10.5); scrivi(`Pratica: ${p.titolo}`, fN, 10.5); y -= 10;
      for (const f of FDOC.firme) {
        if (y < 200) { pg = doc.addPage([W, H]); y = H - 70; }
        const im = await doc.embedPng(f.png), k = Math.min(220 / im.width, 90 / im.height);
        scrivi(`${f.nome}${f.ruolo ? " - " + f.ruolo : ""}`, fB, 11);
        scrivi(`Firmato il ${new Date(f.d).toLocaleString("it-IT", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit" })}`, fN, 9.5, rgb(0.3, 0.3, 0.3));
        pg.drawImage(im, { x: X, y: y - im.height * k, width: im.width * k, height: im.height * k }); y -= im.height * k + 6;
        pg.drawLine({ start: { x: X, y }, end: { x: X + 240, y }, thickness: 0.6, color: rgb(0.5, 0.5, 0.5) }); y -= 22;
      }
      y -= 6;
      scrivi("Impronta del documento (SHA-256 del testo firmato):", fB, 9); scrivi(hash || "non disponibile su questo dispositivo", fN, 8, rgb(0.25, 0.25, 0.25)); y -= 6;
      scrivi("Firma elettronica semplice raccolta su un dispositivo dello studio, con il consenso dei firmatari (art. 3 n. 10 Reg. UE 910/2014 eIDAS; art. 20 D.Lgs. 82/2005 CAD). Qualsiasi modifica al testo cambia l'impronta. Non sostituisce la firma digitale qualificata richiesta per le istanze agli enti.", fN, 8.5, rgb(0.3, 0.3, 0.3));
      doc.setSubject("Documento firmato - impronta SHA-256 " + hash); doc.setKeywords(["firmato", hash]); doc.setModificationDate(new Date());
      const blob = new Blob([await doc.save()], { type: "application/pdf" }), nome = `${tit} - firmato ${new Date().toISOString().slice(0, 10)}.pdf`.replace(/[\\/:*?"<>|]/g, "-");
      await addDoc({ id: nuovoId(), pid, nome, mime: "application/pdf", size: blob.size, blob, creato: Date.now(), escluso: true, cat: "Contratti e atti", firma: { chi: FDOC.firme.map((f) => f.nome), hash } });
      m.firmato = { d: Date.now(), chi: FDOC.firme.map((f) => f.nome), hash }; m.st = "firmato"; put("ass_p_" + pid, M); p.agg = Date.now(); salvaLista();
      chiudiFirmaDoc(); await caricaDocs(pid);
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = nome; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
    } catch (e) { if (bt) { bt.disabled = false; bt.textContent = "📄 Crea il PDF firmato"; } const er = document.createElement("p"); er.className = "ass-err"; er.textContent = "Non sono riuscito a creare il PDF: " + (e.message || e); (document.querySelector(".ass-fdoc-box") || document.body).appendChild(er); }
  }
  document.addEventListener("click", (e) => {
    const t = e.target, f = t.closest("[data-ass-fdoc]");
    if (f) { apriFirmaDoc(A.aperta, +f.dataset.assFdoc); return; }
    if (t.closest("[data-fdoc-x]")) { chiudiFirmaDoc(); return; }
    if (t.closest("[data-fdoc-pulisci]")) { const c = document.getElementById("ass-fdoc-c"); if (c) { c.getContext("2d").clearRect(0, 0, c.width, c.height); c.dataset.vuota = "1"; } return; }
    if (t.closest("[data-fdoc-ok]")) { confermaFirmaDoc(); return; }
    if (t.closest("[data-fdoc-pdf]")) { pdfFirmato(); return; }
  });
  window._apriFirmaDoc = apriFirmaDoc;

  // ---------- ♻️ CACHE delle risposte (riassunti video, "cosa cambia"): una domanda già fatta non si ripaga ----------
  function cacheGet(k) { const C = get("ass_cache", {}), x = C[k]; return x && Date.now() - x.d < 60 * 864e5 ? x : null; }
  function cachePut(k, t) { const C = get("ass_cache", {}); C[k] = { t: String(t).slice(0, 8000), d: Date.now() }; const L = Object.entries(C).sort((a, b) => b[1].d - a[1].d).slice(0, 25); put("ass_cache", Object.fromEntries(L)); }
  // ---------- 📖 DIZIONARIO DELLA DETTATURA: sigle scritte giuste ----------
  const DIZ_BASE = [["c i l a|c\\.i\\.l\\.a\\.?|cila|scila|chila", "CILA"], ["cilas|c i l a s", "CILAS"], ["s c i a|s\\.c\\.i\\.a\\.?|scia", "SCIA"], ["doc ?fa|dock ?fa|doc far", "DOCFA"], ["d u r c|durc|durk", "DURC"], ["pre ?geo", "Pregeo"],
    ["a p e", "APE"], ["i m u|imu", "IMU"], ["d p r|dpr", "DPR"], ["p s c|psc", "PSC"], ["p o s|pos", "POS"], ["d v r|dvr", "DVR"], ["s u a p|suap", "SUAP"], ["s u e", "SUE"], ["c p i|cpi", "CPI"], ["p e c|pec", "PEC"], ["spid", "SPID"],
    ["salva casa|salvacasa", "Salva Casa"], ["sisma ?bonus", "Sismabonus"], ["eco ?bonus", "Ecobonus"], ["super ?bonus", "Superbonus"], ["pri ?mus", "PriMus"], ["ter ?mus", "TerMus"], ["cer ?tus", "CerTus"], ["acca software|h software|acca", "ACCA"], ["norma ?ttiva", "Normattiva"], ["sister", "Sister"], ["c t u|ctu", "CTU"], ["i v a|iva", "IVA"], ["c f|codice fiscale", "codice fiscale"]];
  const escRe = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  function correggiDettatura(t) {
    let x = String(t || ""); const regola = (da, a) => { try { x = x.replace(new RegExp(`(?<![\\p{L}\\d])(?:${da})(?![\\p{L}\\d])`, "giu"), a); } catch (e) {} };
    get("ass_dettatura", []).forEach((r) => r.da && regola(escRe(r.da.trim()).replace(/\s+/g, "\\s+"), r.a));
    DIZ_BASE.forEach(([da, a]) => regola(da.replace(/ /g, "\\s*"), a));
    return x;
  }
  function pannelloDiz() {
    const L = get("ass_dettatura", []);
    return `<div class="ass-nuova ass-diz"><div class="ass-fald-top"><b>📖 Dizionario della dettatura</b><button class="mini" data-ass-diz>Chiudi</button></div><small class="ass-nota">Quando detti, queste parole vengono scritte giuste. Aggiungi le tue: ciò che il telefono capisce male → come va scritto.</small>
      ${L.map((r, k) => `<div class="ass-comp"><span><b>${esc(r.da)} → ${esc(r.a)}</b></span><button class="mini" data-ass-dizdel="${k}" aria-label="Elimina">✕</button></div>`).join("")}
      <div class="ass-form"><input id="ass-diz-da" class="ass-cerca" placeholder="Il telefono scrive (es. ciglia)"><input id="ass-diz-a" class="ass-cerca" placeholder="Va scritto (es. CILA)"><button class="pop-btn" data-ass-dizadd>Aggiungi</button></div>
      ${pannelloWhisper()}
      <details><summary>Già incluse (${DIZ_BASE.length})</summary><small class="ass-nota">${DIZ_BASE.map((r) => esc(r[1])).filter((v, i, a) => a.indexOf(v) === i).join(" · ")}</small></details></div>`;
  }
  function pannelloWhisper() {
    const W = window.Whisper; if (!W) return "";
    const mo = W.motore(), md = W.modello(), st = A.whisperPrep || (W.pronto() ? "✅ Modello già scaricato: funziona anche senza rete" : "");
    return `<div class="ass-whisper"><b>🎙️ Chi trascrive quando detti</b>
      <label class="ass-chk"><input type="radio" name="ass-wm" value="telefono" data-ass-wmotore${mo !== "whisper" && mo !== "cloudflare" ? " checked" : ""}> Riconoscimento del telefono (Google, serve la rete, scrive mentre parli)</label>
      <label class="ass-chk"><input type="radio" name="ass-wm" value="whisper" data-ass-wmotore${mo === "whisper" ? " checked" : ""}${W.disponibile() ? "" : " disabled"}> Whisper sul telefono (gratis, privato, anche offline: trascrive quando tocchi ⏹)</label>
      <label class="ass-chk"><input type="radio" name="ass-wm" value="cloudflare" data-ass-wmotore${mo === "cloudflare" ? " checked" : ""}${W.disponibile() && W.cloudflare && W.cloudflare() ? "" : " disabled"}> ☁️ Whisper grande su Cloudflare (gratis nel tuo Worker, più preciso per riunioni lunghe e dialetto; serve la rete${W.cloudflare && W.cloudflare() ? "" : " · si accende col passo 4 dell'ufficio H24"})</label>
      ${mo === "whisper" ? `<div class="ass-form"><select id="ass-wmod" class="ass-cerca" data-ass-wmod>${Object.entries(W.MODELLI).map(([k, v]) => `<option value="${k}"${k === md ? " selected" : ""}>${v.nome}</option>`).join("")}</select><button class="pop-btn" data-ass-wprep>⬇️ Scarica ora</button></div>` : ""}
      ${st ? `<small class="ass-nota">${esc(st)}</small>` : ""}
      <small class="ass-nota">Il modello si scarica una sola volta (meglio col Wi-Fi) e resta nel telefono. La voce non esce dal telefono.</small></div>`;
  }
  // ---------- 🌍 ISTRUZIONI PER LA SQUADRA in altre lingue (traduzione + voce) ----------
  const LINGUE = [["ro", "Romeno", "ro-RO"], ["sq", "Albanese", "sq-AL"], ["uk", "Ucraino", "uk-UA"], ["ar", "Arabo", "ar-SA"], ["bn", "Bengalese", "bn-BD"], ["hi", "Hindi", "hi-IN"], ["pa", "Punjabi", "pa-IN"], ["pl", "Polacco", "pl-PL"], ["en", "Inglese", "en-GB"], ["fr", "Francese", "fr-FR"], ["es", "Spagnolo", "es-ES"], ["zh", "Cinese", "zh-CN"]];
  function pannelloSquadra(p) {
    const S = A.sq && A.sq.pid === p.id ? A.sq : {}, l = get("ass_sq_l", "ro"), lg = LINGUE.find((x) => x[0] === (S.l || l)) || LINGUE[0], ult = p.squadra || [];
    return `<details class="ass-azioni ass-sq"${A.sqApri ? " open" : ""}><summary>🌍 Istruzioni per la squadra in altre lingue</summary>
      <textarea id="ass-sq-in" rows="4" placeholder="es. Domani alle 7:30 si getta il solaio: casco e imbracatura obbligatori, nessuno sotto la gru.">${esc(A.sqIn || "")}</textarea>
      <div class="ass-form"><select id="ass-sq-l" class="ass-cerca">${LINGUE.map((x) => `<option value="${x[0]}"${x[0] === lg[0] ? " selected" : ""}>${x[1]}</option>`).join("")}</select><button class="pop-btn" data-ass-sqtrad${S.busy ? " disabled" : ""}>${S.busy ? "⏳ Traduco…" : "🌍 Traduci"}</button></div>
      ${S.err ? `<p class="ass-nota">⚠️ ${esc(S.err)}</p>` : ""}
      ${S.tr ? `<div class="ass-sq-out" dir="auto" lang="${lg[0]}">${esc(S.tr).replace(/\n/g, "<br>")}</div><small class="ass-nota">Controllo, ritradotto in italiano: ${esc(S.it || "")}${S.cache ? " · ♻️ già tradotto, nessuna domanda consumata" : ""}</small>
      <div class="ass-vbtn"><button class="mini ass-si" data-ass-sqplay>🔊 Ascolta</button><button class="mini" data-ass-sqinv="wa">WhatsApp</button><button class="mini" data-ass-sqinv="copia">Copia</button></div>` : ""}
      ${ult.length ? `<small class="ass-nota">Ultime: ${ult.slice(-4).reverse().map((u, k) => `<button class="chip" data-ass-sqult="${ult.length - 1 - k}">${esc((LINGUE.find((x) => x[0] === u.l) || [, u.l])[1])}: ${esc(u.it.slice(0, 30))}…</button>`).join("")}</small>` : ""}
      <small class="ass-nota">La traduzione la fa l'IA (1 domanda): fai controllare le istruzioni di sicurezza importanti. La voce usa Gemini se disponibile, altrimenti quella del telefono.</small></details>`;
  }
  async function traduciSquadra(p) {
    const testo = (($("#ass-sq-in") || {}).value || A.sqIn || "").trim(), l = (($("#ass-sq-l") || {}).value || get("ass_sq_l", "ro")), lg = LINGUE.find((x) => x[0] === l) || LINGUE[0];
    A.sqIn = testo; A.sqApri = true; put("ass_sq_l", l); if (!testo) return;
    const k = "tr:" + l + ":" + testo.toLowerCase().replace(/\s+/g, " "), hit = cacheGet(k);
    const fine = (j, cache) => { A.sq = { pid: p.id, l, tr: j.tr, it: j.it, cache }; (p.squadra = p.squadra || []).push({ l, it: testo.slice(0, 500), tr: j.tr.slice(0, 2000), back: (j.it || "").slice(0, 600), d: Date.now() }); p.squadra = p.squadra.slice(-10); salvaLista(); aggiorna(); };
    if (hit) { try { return fine(JSON.parse(hit.t), true); } catch (e) {} }
    A.sq = { pid: p.id, l, busy: true }; aggiorna();
    try {
      const r = await rispondi(testo, { leggero: true, sistema: `Sei un traduttore per i cantieri edili. Traduci in ${lg[1]} le istruzioni del tecnico per gli operai: frasi brevi e chiare, parole semplici, numeri, orari e misure identici, termini di sicurezza precisi (casco, imbracatura, ponteggio, DPI). Poi ritraduci la tua traduzione in italiano per il controllo. Rispondi SOLO con JSON valido: {"tr":"testo in ${lg[1]}","it":"ritraduzione in italiano"}` });
      const j = jsonOk(r.testo); if (!j.tr) throw new Error("vuota");
      cachePut(k, JSON.stringify({ tr: j.tr, it: j.it || "" })); fine(j, false);
    } catch (e) { A.sq = { pid: p.id, l, err: "Traduzione non riuscita: riprova tra poco." }; aggiorna(); }
  }
  async function ascoltaSquadra() {
    const S = A.sq || {}; if (!S.tr) return; const lg = LINGUE.find((x) => x[0] === S.l) || LINGUE[0], key = get(K.key, "");
    if (key && get("ass_tts_skip", 0) < Date.now()) {
      try {
        const d = await chiama(key, await modelloTTS(key), { contents: [{ parts: [{ text: `Read aloud in ${lg[1]} (language code ${lg[2]}), slowly and clearly, like a site foreman giving instructions:\n\n${S.tr}` }] }], generationConfig: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: "Kore" } } } } });
        const part = (((d.candidates || [])[0] || {}).content || {}).parts || [], dato = part.find((x) => x.inlineData || x.inline_data) || {}, inl = dato.inlineData || dato.inline_data;
        if (inl && inl.data) { const rate = +((/rate=(\d+)/.exec(inl.mimeType || inl.mime_type || "") || [0, 24000])[1]), bin = atob(inl.data), n = bin.length >> 1, f = new Float32Array(n);
          for (let q = 0; q < n; q++) { let x = bin.charCodeAt(2 * q) | (bin.charCodeAt(2 * q + 1) << 8); if (x >= 32768) x -= 65536; f[q] = x / 32768; }
          const pf = pulisciAudio(f, rate), ctx = (V.ctx = V.ctx || new (window.AudioContext || window.webkitAudioContext)()), buf = ctx.createBuffer(1, pf.length, rate); buf.getChannelData(0).set(pf); const src = ctx.createBufferSource(); src.buffer = buf; src.connect(ctx.destination); src.start(); return; }
      } catch (e) { if (e.stato === 429 || e.stato === 403 || e.stato === 404 || e.stato === 400) put("ass_tts_skip", e.stato === 429 ? domaniNove() : Date.now() + 864e5); }
    }
    if ("speechSynthesis" in window) { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(S.tr); u.lang = lg[2]; const v = speechSynthesis.getVoices().find((x) => x.lang.replace("_", "-").toLowerCase().startsWith(lg[0])); if (v) u.voice = v; else A.sq.err = `Il telefono non ha una voce in ${lg[1]}: la lettura potrebbe non essere corretta. Puoi aggiungerla nelle impostazioni di sintesi vocale.`; u.rate = 0.9; speechSynthesis.speak(u); aggiorna(); }
  }

  // ---------- 📅 PROPONI GLI ORARI al cliente ----------
  const orariStudio = () => Object.assign({ giorni: [1, 2, 3, 4, 5], ore: ["09:30", "11:30", "15:30", "17:30"] }, get("ass_orari", {}));
  function occupati() { const S = new Set(); PR.forEach((q) => (q.compiti || []).forEach((c) => { if (c.d && c.h && !c.ok) S.add(c.d + " " + c.h); })); return S; }
  function slotLiberi(n = 3) {
    const O = orariStudio(), occ = occupati(), out = [], d = new Date(); d.setHours(0, 0, 0, 0);
    for (let g = 1; g < 30 && out.length < n; g++) { const x = new Date(d.getTime() + g * 864e5); if (!O.giorni.includes(x.getDay())) continue; const ds = ymd(x);
      const libera = O.ore.find((h, k) => !occ.has(ds + " " + h) && (k + out.length) % 2 === out.length % 2) || O.ore.find((h) => !occ.has(ds + " " + h)); if (libera) out.push({ d: ds, h: libera }); }
    return out;
  }
  const ymd = (x) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
  const fmtSlot = (s) => new Date(s.d + "T" + s.h).toLocaleString("it-IT", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
  function pannelloOrari(p) {
    const cl = cliente(p.cliente) || {}, S = A.slot || (A.slot = slotLiberi(3)), tipo = A.slotTipo || "Sopralluogo", man = checklistDoc(p).filter((c) => c.st === "manca").map((c) => c.t).slice(0, 5);
    const testo = `Gentile ${cl.nome || "cliente"},\nper ${tipo === "Sopralluogo" ? "il sopralluogo" : tipo === "Telefonata" ? "una telefonata" : tipo === "Videochiamata" ? "una videochiamata" : "un incontro in studio"} sulla pratica «${p.titolo}» le propongo:\n${S.map((s, k) => `${k + 1}) ${fmtSlot(s)}`).join("\n")}\nMi risponda con il numero che preferisce.${man.length && tipo !== "Telefonata" ? `\nSe può, porti o mi mandi prima:\n${man.map((x) => "- " + x).join("\n")}` : ""}\nGrazie,\n${[tecnico().titolo, tecnico().nome].filter(Boolean).join(" ") || "lo Studio"}`;
    return `<div class="ass-docs ass-orari"><div class="ass-fald-top"><b>📅 Proponi gli orari al cliente</b><button class="mini" data-ass-orari>Chiudi</button></div>
      <label class="ass-campo"><small>Tipo</small><select id="ass-sl-tipo">${["Sopralluogo", "Incontro in studio", "Telefonata", "Videochiamata"].map((x) => `<option${x === tipo ? " selected" : ""}>${x}</option>`).join("")}</select></label>
      ${S.map((s, k) => `<div class="ass-form ass-slot"><b>${k + 1})</b><input type="date" data-sl-d="${k}" value="${s.d}" class="ass-cerca"><input type="time" data-sl-h="${k}" value="${s.h}" class="ass-cerca"></div>`).join("")}
      <small class="ass-nota">Orari liberi presi dall'agenda di tutte le pratiche (giorni e fasce si cambiano in 📅 Agenda).</small>
      <textarea id="ass-sl-testo" rows="9">${esc(testo)}</textarea>
      <div class="ass-vbtn"><button class="mini ass-si" data-ass-slinvia="wa">WhatsApp</button><button class="mini" data-ass-slinvia="mail">Email</button><button class="mini" data-ass-slinvia="copia">Copia</button></div>
      <b class="ass-sl-sc">Il cliente ha scelto:</b><div class="ass-vbtn">${S.map((s, k) => `<button class="mini" data-ass-slok="${k}">${k + 1}) ${esc(fmtSlot(s))}</button>`).join("")}</div></div>`;
  }

  // ---------- 🎓 Fammi studiare: test d'ingresso, percorso a tappe, lezioni, esercizi, cose imparate ----------
  const appresoDi = (pid) => get("ass_appreso", []).filter((x) => x.pid === pid);
  function istrCorso(p) {
    const c = p.corso || {}, T = c.tappe || [], ap = appresoDi(p.id);
    return `Sei il DOCENTE di un percorso di studio per il tecnico che usa l'app (non è un cliente). Argomento: «${c.arg}». Insegni in italiano semplice, con esempi di cantiere e di pratiche reali, citando le norme solo se ne sei certo o se sono nelle fonti dello studio.
Metodo, in quest'ordine:
1. TEST D'INGRESSO (se il percorso non ha ancora tappe): fai UNA domanda alla volta (al massimo 5 in tutto) sui prerequisiti dell'argomento. A ogni domanda chiedi anche «Quanto sei sicuro? e perché?». Dalle risposte, dalla sicurezza dichiarata e dal ragionamento capisci DOVE si blocca davvero la comprensione (una risposta giusta data tirando a indovinare non è ancora una cosa saputa).
2. PERCORSO: dopo il test scrivi la mappa delle tappe, dalla base all'obiettivo, una per riga nel formato esatto «TAPPA: <numero> | <titolo breve> | <fatto|ora|dopo>» (fatto = già la sa, ora = quella che si fa adesso, dopo = da fare). Riscrivi TUTTE le righe TAPPA ogni volta che lo stato cambia.
3. LEZIONE della tappa «ora»: prima chiedi di PROVARE A PREVEDERE la risposta a una situazione concreta, poi spiega in breve, poi una domanda di verifica. Se emerge un equivoco correggilo SUBITO, prima di andare avanti.
4. ESERCIZI: quando la tappa è capita, proponi 1-2 casi pratici di cantiere/pratica diversi tra loro, adattati a come ragiona; dai un suggerimento solo se lo chiede o sbaglia.
5. Quando una cosa è capita davvero, scrivi una riga «APPRESO: <la regola o il concetto in una frase> | <fonte: norma, notizia o documento>» e aggiorna le TAPPE.
Una cosa alla volta: messaggi brevi, adatti al telefono, sempre con una domanda finale.
${T.length ? "Mappa attuale: " + T.map((t) => `${t.n}. ${t.t} (${t.s})`).join("; ") + "." : "Il percorso non ha ancora tappe: inizia o continua il test d'ingresso."}
${ap.length ? "Già appreso in questo percorso: " + ap.map((x) => x.t).join("; ") + "." : ""}`;
  }
  function novitaCorso(p) {
    const ap = appresoDi(p.id); if (!ap.length || typeof state === "undefined" || !state.news) return [];
    const da = Math.max(Math.min(...ap.map((x) => x.d)), p.corso.visto || 0), w = [...new Set(normQ(p.corso.arg).match(/[a-z0-9]{5,}/g) || [])].map((x) => x.slice(0, -1));
    if (!w.length) return [];
    return state.news.filter((n) => Date.parse(n.pubblicata || n.visto || 0) > da && w.some((x) => normQ(n.titolo).includes(x))).slice(0, 3);
  }
  function pannelloCorso(p) {
    const T = (p.corso || {}).tappe || [], N = novitaCorso(p), ap = appresoDi(p.id);
    return `<div class="ass-corso"><b>🎓 ${esc(p.corso.arg)}</b>${T.length ? `<ol class="ass-tappe">${T.map((t) => `<li class="t-${t.s}">${t.s === "fatto" ? "✅" : t.s === "ora" ? "👉" : "🔒"} ${esc(t.t)}</li>`).join("")}</ol><small>${T.filter((t) => t.s === "fatto").length}/${T.length} tappe · ${ap.length} cose imparate</small>` : `<small>Prima un breve test d'ingresso: rispondi e di' anche quanto sei sicuro e perché.</small>`}
      ${N.length ? `<div class="ass-drift">⚠️ <b>Novità su quello che hai studiato:</b> ${N.map((n) => esc(n.titolo)).join(" · ")} <button class="mini ass-si" data-ass-ripassa>🔁 Cosa cambia?</button></div>` : ""}</div>`;
  }

  // ---------- 🪪 scheda professionale di ogni esperto: missione, regole, come misura un lavoro fatto bene ----------
  const SCHEDA = {
    commercialista: ["Far pagare al cliente il giusto, nei tempi giusti, scegliendo il regime e le agevolazioni migliori.", "nessuna scadenza mancata, nessuna sanzione, risparmio fiscale documentato"],
    caf: ["Seguire le pratiche fiscali e assistenziali della famiglia (730, ISEE, IMU, successioni) senza errori.", "dichiarazioni accolte, rimborsi ottenuti, ISEE corretto al primo invio"],
    geometra: ["Mettere in regola gli immobili: catasto, titoli edilizi, rilievi, stime e pratiche comunali.", "pratica accolta senza integrazioni, dati catastali coerenti con lo stato reale"],
    ingegnere: ["Progettare e verificare strutture, impianti ed energia in sicurezza e secondo le norme tecniche.", "calcoli verificabili, nessuna non conformità, costi e tempi rispettati"],
    architetto: ["Dare forma e qualità al progetto rispettando vincoli, paesaggio e regole urbanistiche.", "progetto approvato dagli enti, cliente soddisfatto della soluzione"],
    geologo: ["Capire il terreno: rischi geologici, sismici e idraulici, indagini e relazione geologica.", "modello del sottosuolo motivato da indagini, rischi segnalati in tempo"],
    agronomo: ["Seguire terreni, fondi agricoli, verde e boschi: stime, piani e contributi rurali.", "domande di contributo accolte, valori agricoli motivati"],
    energia: ["Ridurre consumi e bollette: diagnosi, rinnovabili, comunità energetiche e incentivi.", "risparmio misurabile in kWh ed euro, incentivi ottenuti"],
    condominio: ["Gestire il condominio con conti chiari, assemblee valide e manutenzioni programmate.", "delibere valide, rendiconto approvato, morosità sotto controllo"],
    acustica: ["Misurare e prevenire il rumore: requisiti acustici, impatto e clima acustico.", "misure ripetibili, limiti rispettati, relazione accettata dall'ente"],
    archeologo: ["Tutelare il patrimonio archeologico nei progetti: verifiche preventive e sorveglianza.", "procedura VPIA chiusa senza blocchi del cantiere"],
    antincendio: ["Rendere sicuri edifici e attività contro l'incendio: progetto, SCIA e pratiche VVF.", "pratica VVF senza prescrizioni, misure di sicurezza applicabili"],
    digitale: ["Mettere lo studio e i clienti in regola col digitale: identità, PEC, firma, conservazione, sicurezza.", "nessun accesso perso, documenti conservati a norma"],
    valutatore: ["Dare il valore giusto agli immobili con metodi riconosciuti e confronti documentati.", "stima motivata e ripetibile, accettata da banca o tribunale"],
    perito: ["Accertare i fatti tecnici in modo imparziale per il giudice o la parte.", "risposte complete ai quesiti, relazione depositata nei termini"],
    sicurezza: ["Proteggere chi lavora in cantiere e in azienda: PSC, POS, DVR, formazione.", "zero infortuni, documenti adeguati al cantiere reale"],
    lavoro: ["Gestire assunzioni, buste paga, contributi e contratti del personale.", "paghe corrette, adempimenti puntuali, nessun contenzioso"],
    avvocato: ["Tutelare i diritti del cliente: pareri, diffide, contratti e cause.", "rischi spiegati prima, termini rispettati, soluzione al minor costo"],
    notaio: ["Rendere sicuri atti e passaggi di proprietà: verifiche, atti, successioni, società.", "atto valido e trascritto, nessuna sorpresa dopo"],
    medico: ["Tutelare la salute dei lavoratori: sorveglianza sanitaria e idoneità.", "visite in scadenza rispettate, idoneità motivate"],
    privacy: ["Proteggere i dati personali e rendere conformi studio e clienti al GDPR.", "registri e informative aggiornati, incidenti gestiti nei termini"],
    qualita: ["Ottenere e mantenere certificazioni, qualificazioni SOA e requisiti per le gare.", "certificazioni rinnovate, requisiti dimostrabili"],
    ambiente: ["Gestire rifiuti, autorizzazioni e impatti ambientali secondo le norme.", "formulari e registri corretti, autorizzazioni in regola"],
    broker: ["Trovare le coperture assicurative giuste e seguire i sinistri.", "massimali adeguati al rischio, sinistri liquidati"],
    finanza: ["Trovare e ottenere contributi, finanziamenti e garanzie per i progetti.", "domande ammesse, fondi incassati, rendicontazione senza revoche"],
    patrimonio: ["Far rendere i risparmi del cliente con il rischio giusto per lui, senza costi nascosti.", "rendimento netto dopo costi e tasse, rischio adatto alla persona, nessuna truffa"],
    mutui: ["Ottenere il credito alle condizioni migliori del momento.", "TAEG più basso trovato, mutuo approvato, rata sostenibile"],
    immobiliare: ["Comprare, vendere o affittare al prezzo giusto e senza sorprese.", "prezzo in linea con la zona, tempi brevi, documenti in regola"],
    azienda: ["Far crescere l'impresa del cliente in regola e con i conti sotto controllo.", "margini e cassa migliorati, adempimenti in regola, obiettivi raggiunti"],
    costruttore: ["Realizzare i lavori a regola d'arte, nei tempi e nei costi, con un cantiere sicuro.", "lavori collaudati, SAL pagati, nessun infortunio"],
  };
  const REGOLE_STUDIO = ["Non inventa norme, numeri, scadenze o link: se non è sicuro lo dice e indica dove verificare", "Non firma e non assevera al posto del professionista abilitato: prepara, spiega e segnala cosa va firmato", "Usa i dati del cliente solo come segnaposto: nomi, codici fiscali e indirizzi restano sul telefono", "Quando la domanda non è sua chiama il collega giusto invece di improvvisare", "Segnala subito rischi, costi e scadenze, anche se non richiesti"];
  function schedaDi(f) {
    const sc = SCHEDA[f.id] || ["", ""], mods = Object.entries(MOD()).filter(([k, m]) => (m.per || []).includes(f.id) && m.sez && m.per[0] === f.id).map(([k, m]) => m.nome).slice(0, 8);
    const az = (STRUMENTI[f.id] || []).filter((k) => AZIONI[k] && !NON_DOC.includes(k)).map((k) => AZIONI[k][0].replace(/^\S+\s/, ""));
    return { missione: sc[0], misura: sc[1], consegna: [...mods, ...az].slice(0, 12), regole: REGOLE_STUDIO, stile: "Prima in parole semplici, poi i dettagli tecnici; frasi brevi; sempre i prossimi passi concreti." };
  }
  const istrScheda = (f) => { const S = schedaDi(f); return S.missione ? `\n\n=== LA TUA SCHEDA PROFESSIONALE ===\nMissione: ${S.missione}\nCosa consegni di solito: ${S.consegna.join("; ") || "pareri e documenti della tua materia"}.\nRegole che non violi mai: ${S.regole.join("; ")}.\nUn lavoro è fatto bene quando: ${S.misura}.\nStile: ${S.stile}` : ""; };

  // ---------- 🚦 controllo prima di inviare ----------
  function controlliInvio(p, m) {
    const out = [], P = prodotti(p.id), i = P.find((x) => x.m === m), M = msgsDi(p.id), k = M.indexOf(m);
    if (!M.slice(k + 1).some((x) => x.rev && x.r === "a") && !m.rivisto) out.push("Non è passato dalla 🐟 revisione a mente fresca");
    if (superato(p, m)) out.push("I dati della pratica sono cambiati dopo che è stato scritto: va rigenerato");
    const vuoti = (compila(m.t, p.id, m.mid).match(/\[[^\]\n]{3,60}\]/g) || []).filter((x) => !/^\[(N|A|B)\d+\]$/.test(x));
    if (vuoti.length) out.push(`${vuoti.length === 1 ? "C'è 1 dato" : "Ci sono " + vuoti.length + " dati"} da completare, per esempio ${[...new Set(vuoti)].slice(0, 3).join(", ")}`);
    const man = checklistDoc(p).filter((c) => c.st === "manca"); if (man.length) out.push(`Nel faldone ${man.length === 1 ? "manca 1 documento" : "mancano " + man.length + " documenti"} (es. ${man[0].t})`);
    if (/\{\{[A-Z]+\.[A-Za-z0-9_.]+\}\}/.test(compila(m.t, p.id, m.mid))) out.push("Ci sono dati del cliente o dell'immobile non ancora inseriti (scheda 👤 Dati)");
    const NL = normeLocale(normeCitate(compila(m.t, p.id, m.mid))).filter((x) => x.H.length || x.rec || (x.R && x.R.abrogata)), NW = ((m.vn || {}).righe || []).filter((r) => /modific|abrog|sostitu|prorog/.test(r.st));
    if (NW.length) out.push(`⚖️ Norme cambiate secondo la verifica web: ${NW.slice(0, 3).map((r) => r.k).join(", ")}`); else if (NL.length) out.push(`⚖️ Modifiche o notizie recenti su ${NL.slice(0, 3).map((x) => x.k).join(", ")}: verifica che il testo sia aggiornato`);
    if (!m.vn && normeCitate(compila(m.t, p.id, m.mid)).length) out.push("⚖️ Le norme citate non sono ancora state verificate sul web");
    return out;
  }

  // ---------- ⚠️ REGISTRO DEI LAVORI AUTOMATICI NON RIUSCITI (idea «silent-failure-hunter» di ECC) ----------
  // prima, se un lavoro automatico falliva (avvisi, vantaggi, giardiniere…), non se ne accorgeva nessuno: ora resta scritto e lo vedi nel contatore
  function problema(dove, e) {
    if (e && e.message === "ANNULLATO") return;
    const msg = !e ? "" : e.stato === 429 ? "limite gratuito delle IA raggiunto" : e.message === "CHIAVE" ? "manca una chiave IA valida" : /Failed to fetch|NetworkError|TEMPO/i.test(e.message || "") ? "nessuna connessione o IA lenta" : String(e.message || e).slice(0, 140);
    put("ass_problemi", [{ d: Date.now(), dove, msg }, ...get("ass_problemi", [])].slice(0, 30));
  }
  // v208: quando un lavoro automatico poi riesce, il suo vecchio avviso sparisce da solo
  function risolto(...dove) {
    const P = get("ass_problemi", []), R = P.filter((x) => !dove.includes(x.dove));
    if (R.length !== P.length) put("ass_problemi", R);
  }
  // ---------- 🔍 DOPPIO CONTROLLO (idea «santa-method» di ECC): una seconda IA, diversa e a mente fresca, ricontrolla i fatti ----------
  const sisCtrl = (max) => `Sei il CONTROLLORE QUALITÀ di uno studio tecnico in provincia di Caserta. Un collega (un'altra IA) ha scritto il testo qui sotto. Tu NON l'hai scritto: lo controlli a mente fresca, con occhio critico, prima che arrivi al titolare. Oggi è il ${oggi()}.
Controlla solo i fatti che contano: norme e articoli citati, importi e percentuali, scadenze e date, requisiti, enti e procedure, e che siano ANCORA IN VIGORE oggi. Usa i risultati della ricerca web e le fonti indicate.
Rispondi SOLO in questo formato:
ESITO: CONFERMATO   (i fatti principali sono giusti e attuali)
oppure
ESITO: DA VERIFICARE   (c'è almeno un errore, un dato superato o un'affermazione importante senza fonte)
poi da 0 a ${max} righe che iniziano con «- », una per problema: cosa non torna e qual è il dato giusto o dove verificarlo. Niente altro. Non inventare problemi: se va bene scrivi solo ESITO: CONFERMATO.`;
  async function doppioControllo(testo, o = {}) {
    const fonti = (o.fonti || []).filter((w) => w && (w.u || w.uri));
    const r = await rispondi(`TESTO DA CONTROLLARE:\n${String(testo).slice(0, 6000)}${fonti.length ? "\n\nFONTI CITATE DAL COLLEGA:\n" + fonti.map((w) => `- ${w.t || w.title || ""} ${w.u || w.uri}`).join("\n") : ""}`,
      { senzaStoria: true, sistema: sisCtrl(o.max || 3) + (o.extra || ""), web: true, queryWeb: o.queryWeb, evita: o.evita });
    const t = String(r.testo || ""), dubbio = /ESITO:\W*DA VERIFICARE/i.test(t), ok = /ESITO:\W*CONFERMATO/i.test(t);
    const punti = t.split("\n").map((x) => x.trim()).filter((x) => /^[-•*]\s+/.test(x)).map((x) => x.replace(/^[-•*]\s+/, "").replace(/\*\*/g, "").slice(0, 300)).slice(0, o.max || 3);
    return { esito: dubbio || (!ok && punti.length) ? "dubbio" : ok ? "ok" : "?", punti, mod: r.modello || "", web: (r.web || []).length > 0, d: Date.now() };
  }
  // 📊 v401 Consumi per tecnico e per lavoro: contati dalle risposte già salvate nelle pratiche (nessuna richiesta in più).
  function consumiPerTecnico() {
    const da = new Date(); da.setDate(1); da.setHours(0, 0, 0, 0); const t0 = da.getTime(), T = {}, L = [];
    PR.forEach((p) => { let n = 0; msgsDi(p.id).forEach((m) => { if (m.r !== "a" || (m.d || 0) < t0 || m.mod === "risposta salvata") return; n++; const k = m.fig || p.fig || "?"; (T[k] = T[k] || { n: 0, ms: 0 }).n++; T[k].ms += m.ms || 0; }); if (n) L.push([p.titolo || "pratica", n]); });
    const A = Object.entries(T).sort((x, y) => y[1].n - x[1].n).slice(0, 8), B = L.sort((x, y) => y[1] - x[1]).slice(0, 6);
    if (!A.length) return "";
    const nome = (id) => { const x = FIGURE.find((y) => y.id === id); return x ? x.ic + " " + x.nome : id; };
    return `<details><summary>Per tecnico e per lavoro (questo mese)</summary>${A.map(([k, v]) => `<div class="ass-comp"><span>${esc(nome(k))}</span><span>${v.n} risposte${v.ms ? " · " + (v.ms / v.n / 1000).toFixed(1) + " s in media" : ""}</span></div>`).join("")}<small class="ass-nota">Le pratiche che hanno chiesto di più</small>${B.map(([t, n]) => `<div class="ass-comp"><span>${esc(String(t).slice(0, 40))}</span><span>${n}</span></div>`).join("")}<small class="ass-nota">Si contano le risposte dei tecnici salvate nelle pratiche di questo telefono; i controlli e i lavori automatici sono nel conteggio sopra.</small></details>`;
  }
  // 📋 v401 Scheda di valutazione di ogni risposta: da quale IA, in quanto tempo, se ha cercato sul web, se è stata ricontrollata. Solo lettura, nessuna richiesta in più.
  function schedaRisposta(m) {
    if (!m || m.r !== "a" || !m.mod || m.uff && !m.ms) return "";
    const web = (m.web || []).length + (m.wf || []).length, c = m.ctrl;
    const dove = /Locale|locale|WebGPU|wllama|web-llm/.test(String(m.mod)) ? "sul telefono" : /salvata/.test(String(m.mod)) ? "dalle risposte salvate" : "online";
    const righe = [["Chi ha risposto", String(m.mod).slice(0, 60)], ["Dove", dove], m.ms ? ["Tempo", (m.ms / 1000).toFixed(1) + " s"] : null, ["Ricerca sul web", web ? web + " fonti" : "no"], ["Ricontrollo", c ? (c.esito === "ok" ? "sì, da " + (c.mod || "un'altra IA") : c.esito === "dubbio" ? "sì, con dubbi" : "non riuscito") : "non fatto"]].filter(Boolean);
    return `<details class="ass-scheda-ris"><summary>📋 Come è nata questa risposta</summary><div class="ass-nota">${righe.map(([k, v]) => `<div><b>${esc(k)}:</b> ${esc(v)}</div>`).join("")}</div></details>`;
  }
  function ctrlHtml(c, i) {
    if (!c) return "";
    const chi = c.mod ? ` <small>· controllato da ${esc(c.mod)}${c.web ? " con ricerca web" : ""}</small>` : "";
    if (c.esito === "ok") return `<div class="ass-ctrl ok">✅ <b>Doppio controllo: confermato</b>${chi}</div>`;
    if (c.esito === "dubbio") return `<div class="ass-ctrl dubbio">⚠️ <b>Doppio controllo: da verificare</b>${c.punti.length ? `<ul>${c.punti.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}${chi}</div>`;
    return `<div class="ass-ctrl">🔍 <b>Doppio controllo non riuscito</b> <small>(IA non disponibili)</small>${i != null ? ` <button class="mini" data-ass-ctrl="${i}">Riprova</button>` : ""}</div>`;
  }
  async function controllaMsg(pid, i) {
    const M = msgsDi(pid), m = M[i]; if (!m || A.attesa) return;
    A.attesa = true; A.inPratica = pid; A.lavoro = pid; A.annullato = false; A.errore = ""; A.inCorso = "🔍 Doppio controllo"; A.docInCorso = null; passo("Una seconda IA, diversa dalla prima, ricontrolla norme, importi e scadenze…");
    try { m.ctrl = await doppioControllo(compila(m.t, pid, m.mid), { fonti: m.wf || (m.web || []).map((w) => ({ t: w.title, u: w.uri })), evita: m.mod, queryWeb: (ultimaQ || "").slice(0, 150) || undefined }); put("ass_p_" + pid, M); }
    catch (e) { A.errore = e.message === "ANNULLATO" ? "" : "Doppio controllo non riuscito: " + (e.stato === 429 ? "limite delle IA gratuite raggiunto, riprova più tardi." : e.message === "CHIAVE" ? "serve una chiave IA (tocca 🔑)." : e.message); }
    A.attesa = false; A.inPratica = null; A.lavoro = null; aggiorna(); prossimoInCoda();
  }
  // ---------- 🚦 AVVISI A TRE LIVELLI (idea dagli allarmi dei sistemi di supporto alle decisioni): solo gli urgenti fanno suonare il telefono ----------
  const LIVELLI = { urgente: ["🔴", "Urgente", 5], attenzione: ["🟠", "Attenzione", 2], info: ["🔵", "Informazione", 0] };
  const livelloDa = (t) => { const x = String(t || "").toLowerCase(); return /urgen/.test(x) ? "urgente" : /attenz/.test(x) ? "attenzione" : /info/.test(x) ? "info" : ""; };
  const CRITERI_LIVELLO = "urgente = va fatto qualcosa entro 30 giorni, oppure c'è un obbligo nuovo, una sanzione o soldi che si perdono se non si agisce subito; attenzione = cambia qualcosa per la pratica ma c'è tempo; info = utile da sapere, nessuna azione richiesta";
  // il telefono suona solo per gli urgenti; gli «attenzione» arrivano in silenzio; le «informazioni» restano solo nell'app
  function notificaLivello(liv, tipo, oggetto, righe, o = {}) { const L = LIVELLI[liv] || LIVELLI.attenzione; if (!L[2]) return; notifica(tipo, (liv === "urgente" ? "URGENTE · " : "") + oggetto, righe, Object.assign({ prio: L[2] }, o)); }
  // scadenza entro N giorni scritta a parole o numeri (es. 31/12/2026, 15 gennaio 2027)
  function scadeEntro(t, giorni) {
    const s = String(t || "").toLowerCase(), MESI = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"];
    let d = null, m = /(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})/.exec(s);
    if (m) d = new Date(+(m[3].length === 2 ? "20" + m[3] : m[3]), +m[2] - 1, +m[1]);
    else if ((m = new RegExp("(\\d{1,2})\\s+(" + MESI.join("|") + ")\\s+(\\d{4})").exec(s))) d = new Date(+m[3], MESI.indexOf(m[2]), +m[1]);
    if (!d || isNaN(d)) return false; const g = (d - Date.now()) / 864e5; return g >= -1 && g <= giorni;
  }

  // ---------- 🐟 revisione a mente fresca + ⚠️ documento da aggiornare ----------
  const hashS = (s) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); };
  function impronta(p, m) {
    if (!p) return "";
    const c = cliente(p.cliente) || {}, cc = {};
    Object.keys(c).sort().filter((k) => !/^(profilo|agg|d|creato|note|id)$/.test(k)).forEach((k) => (cc[k] = c[k]));
    return hashS(JSON.stringify({ c: cc, i: p.imm || {}, d: m.mid ? (p.moduli || {})[m.mid] || {} : null }));
  }
  const eDoc = (m) => !!(m && m.r === "a" && (m.mid || m.doc) && !m.rev);
  const superato = (p, m) => !!(eDoc(m) && m.imp && impronta(p, m) !== m.imp);
  function sistemaRevisore(pid, info) {
    const p = pratica(pid) || {};
    return `Sei un REVISORE ESTERNO e indipendente dello studio tecnico: un professionista esperto che NON ha partecipato alla conversazione e vede questo documento per la prima volta, «a mente fresca».
Hai SOLO: il documento da rivedere, i dati della pratica e le fonti dello studio. Non dare per scontato nulla che non sia scritto lì.
Controlla con occhio critico:
1. ERRORI: dati che non tornano tra loro o con i dati della pratica, conti, date, riferimenti catastali, nomi.
2. IPOTESI NON DICHIARATE: cose date per scontate che andrebbero verificate o scritte.
3. NORME: riferimenti sbagliati, superati o mancanti (cita solo norme che conosci con certezza o che trovi nelle fonti).
4. PARTI MANCANTI: sezioni, allegati, firme, dichiarazioni che un ente o il cliente si aspetterebbe.
5. RISCHI DI RESPONSABILITÀ per il tecnico.
I segnaposto tra {{…}} sono dati che l'app inserisce da sola: non sono errori, salvo che risultino ancora vuoti.
Rispondi in italiano semplice con: «🐟 Revisione a mente fresca» come titolo, poi i problemi trovati in elenco numerato dal più grave (per ognuno: dove, cosa non va, come correggerlo), poi in fondo il verdetto su una riga: «✅ Pronto da inviare» oppure «✏️ Da correggere» (con il numero di punti da sistemare). Se non trovi problemi veri dillo: non inventarne.
Tipo di documento: ${info.nome || "documento"}.${info.punto ? `\nRIVEDI DAL PUNTO DI VISTA DEL ${info.punto.nome.toUpperCase()} (${String(info.punto.ruolo || "").split(":")[0]}): concentrati sugli aspetti della tua professione e dillo nel titolo («🐟 Revisione del ${info.punto.nome}»).` : ""}${(p.fatti || []).length ? "\nFatti accertati della pratica: " + p.fatti.map((x) => x.t).join("; ") : ""}${info.mid ? "\nDati del modulo compilati:\n" + datiPerIA(p, info.mid) : ""}`;
  }

  // v206 REGOLA 1: quello che scrivi o detti non si tocca mai. Si svuota il riquadro solo se il testo è proprio quello appena inviato da te
  // (prima ogni risposta di un collega svuotava il riquadro e cancellava la domanda che stavi scrivendo).
  function svuotaBozza(testo) { const t = String(testo || "").trim(); if (!t) return; if (String(A.bozza || "").trim() === t) A.bozza = ""; const i0 = $("#ass-in"); if (i0 && i0.value.trim() === t) { i0.value = ""; aggiornaBarra(i0); } }
  async function invia(testo, opz = {}) {
    testo = (testo || "").trim();
    const pid = opz.pid || A.aperta;
    if (testo && !opz.nascondi && !opz.daApp && pid) { catastaliDaTesto(pratica(pid), testo); trovaSullaMappa(pratica(pid), testo); }
    if (!opz.cache && A.bozzaCache && testo === A.bozzaCache.q) { opz = Object.assign({}, opz, { cache: A.bozzaCache.k }); A.bozzaCache = null; }
    if ((!testo && !opz.azione && !opz.modulo && !opz.swDoc) || !pid) return;
    if (A.attesa) { // un lavoro è già in corso: questo va in coda e parte da solo dopo
      if (!opz.nonInCoda) {
        // 💾 anche il messaggio in coda si salva SUBITO nella chat (prima restava solo in memoria: chiudendo l'app andava perso)
        let uD = opz.uD;
        if (!uD && testo && !opz.nascondi && !opz.azione && !opz.modulo && !opz.swDoc) { const M0 = msgsDi(pid), um = { r: "u", t: testo, d: Date.now(), a: opz.fig || A.fig, att: true, coda: true, cli: opz.cliente ? true : undefined }; M0.push(um); put("ass_p_" + pid, M0); uD = um.d; }
        A.coda.push({ testo, opz: Object.assign({}, opz, { pid, fig: opz.fig || A.fig, inCoda: true, uD }), titolo: etichettaLavoro(testo, opz), pid }); if (A.aperta === pid && !opz.nascondi) svuotaBozza(testo); aggiorna(); }
      return;
    }
    A.lavoro = pid;
    if (!opz.intervento && !opz.tieniVoce) zitto();
    if (testo && !opz.nascondi && !opz.azione && !opz.modulo && !opz.swDoc && !opz.daApp) { // daApp: domanda preparata da un tasto dell'app, non è una richiesta del cliente
      annota(pid, testo);
      const pp = pratica(pid); // pratica aperta dal fascicolo: alla prima richiesta va al professionista giusto
      if (pp && pp.coll && pp.coll.attiva && pp.coll.coda.length && !opz.intervento && !opz.dentroColloquio) { A.bozza = ""; const i0 = $("#ass-in"); if (i0) i0.value = ""; rispostaColloquio(pid, testo); return; }
      // 💾 presentazione, incarico o problema scritti dentro una pratica: si salvano subito nelle note e nella memoria, anche senza IA
      if (pp && (/nuov[oa]\s+client|incaric|mi chiamo|il mio problema|ho un problema/i.test(testo) || (!msgsDi(pid).some((m) => m.r === "u") && !(pp.note || "").trim()))) ricordaRichiesta(pp, testo, msgsDi(pid).some((m) => m.r === "u"));
      if (pp && / – nuova pratica$/.test(pp.titolo) && !msgsDi(pid).some((m) => m.r === "u")) { const sm = smista(testo), cl = cliente(pp.cliente), ogg = /\b(?:deve|devo|vuole|vorrebbe|dobbiamo|bisogna|serve)\s+(?:fare\s+|realizzare\s+)?(.{4,60}?)(?:[.;]|$)/i.exec(testo); pp.fig = sm.fig; pp.team = sm.team; A.fig = sm.fig; pp.titolo = `${cl ? cl.nome + " – " : ""}${ogg ? ogg[1] : testo.slice(0, 50)}`; salvaLista(); }
      else if (pp && !opz.fig && !opz.intervento && !opz.dentroColloquio && msgsDi(pid).some((m) => m.r === "u")) { // v225: domanda di un altro settore → risponde il tecnico di quel settore
        const altro = tecnicoPerDomanda(testo, pp.fig);
        if (altro) { opz = Object.assign({}, opz, { fig: altro }); if (!(pp.team || []).includes(altro)) { pp.team = [...(pp.team || []), altro]; salvaLista(); }
          const M0 = msgsDi(pid), fa = FIGURE.find((x) => x.id === altro); M0.push({ r: "v", k: "nota", t: `${fa.ic} Domanda di un altro settore: risponde ${fa.nome}`, d: Date.now() }); put("ass_p_" + pid, M0); }
      }
    }
    const mo = opz.modulo && MOD()[opz.modulo];
    if (opz.azione === "sintesi") { const ps = pratica(pid) || {}; opz = Object.assign({}, opz, { extra: [opz.extra, (ps.compiti || []).length ? "COMPITI: " + ps.compiti.map((c) => `${c.ok ? "[fatto] " : ""}${c.t}${c.d ? " (entro " + c.d + ")" : c.q ? " (" + c.q + ")" : ""}`).join("; ") : "", (ps.decisioni || []).length ? "DECISIONI: " + ps.decisioni.map((d) => `${d.t}${d.ok ? " → deciso: " + d.scelta : " (da decidere)"}`).join("; ") : ""].filter(Boolean).join("\n") }); }
    const az = opz.azione === "quale" ? [AZIONI.quale[0], promptQuale(pratica(pid))] : opz.swDoc ? [`🧰 ${opz.swDoc}`, swPrompt(opz.swDoc, testo)] : opz.azione ? AZIONI[opz.azione] : mo ? [`${mo.ic} ${mo.nome}`, mo.istr + "\n\nUsa questi DATI DEL MODULO compilati dall'utente (dove trovi {{MOD.…}} scrivi esattamente quel segnaposto: l'app lo sostituirà con il dato vero):\n" + datiPerIA(pratica(pid), opz.modulo)] : null;
    const docAz = !!az && !NON_DOC.includes(opz.azione);
    if (docAz && !opz.scaletta && !opz.scalOk && opz.azione !== "ricerca" && opz.azione !== "sintesi" && get("ass_scaletta", true)) opz = Object.assign({}, opz, { scaletta: true });
    const mostra = az ? `${opz.scaletta ? "📑 Scaletta: " : ""}${az[0]}${testo ? " — " + testo : ""}` : testo;
    A.errore = ""; if (A.aperta === pid && !opz.inCoda && !opz.nascondi) svuotaBozza(testo); A.attesa = true; A.figLav = opz.fig || A.fig; A.annullato = false; A.inCorso = mostra; A.passo = ""; A.inPratica = pid; A.docInCorso = docAz && !opz.scaletta ? az[0] : null; if (A.docInCorso && A.aperta === pid && !opz.inCoda) A.ptab = "chat";
    aggiorna();
    let autoC = null;
    // 💾 il messaggio dell'utente si salva SUBITO nella pratica (prima era salvato solo dopo la risposta dell'IA: se nessuna IA rispondeva, andava perso)
    let uMsg = null;
    if (!opz.nascondi) { const M0 = msgsDi(pid), vec = opz.uD && M0.find((m) => m.r === "u" && m.d === opz.uD);
      if (vec) { uMsg = vec; uMsg.att = true; delete uMsg.coda; delete uMsg.nr; } else { uMsg = { r: "u", t: mostra, d: Date.now(), a: opz.fig || A.fig, att: true }; M0.push(uMsg); }
      if (opz.cliente) uMsg.cli = true; if (opz.azione || opz.modulo || opz.swDoc) uMsg.nrp = true;
      put("ass_p_" + pid, M0); if (A.aperta === pid) { A.seguo = true; A.nuovi = 0; pillNuovi(); } }
    // 🏢 se chiudi l'app mentre aspetti, questa domanda (anonima) passa all'ufficio H24 che finisce la risposta
    A.chatCorrente = uMsg && !uMsg.nrp ? { pid, uD: uMsg.d, fig: opz.fig || A.fig, msgs: null } : null;
    try {
      { const pL = pratica(pid); if (pL && window.Geo && testo && !luogoFresco(pL) && haPunto(pL) && /vincol|fium|torrent|\bcanale|zona (sismic|climatic|omi|rossa|agricol|di rispetto)|sismic|frana|frane|alluvion|cimiter|\bomi\b|\bprg\b|\bpuc\b|quota sul mare|bosc|parco nazional|parco regional|ferrovi|fascia di rispetto|paesaggistic|idrogeolog|natura 2000|zona climatica|elettrodott/i.test(testo)) { passo("Interrogo le mappe del luogo (vincoli, rischi, fasce)…"); await Promise.race([aggiornaLuogo(pL), new Promise((ok) => setTimeout(ok, 15000))]); } }
      const docs = (A.docs[pid] || []).filter((d) => !d.escluso);
      let parti = [];
      if (docs.length) { passo(`Leggo ${docs.length} document${docs.length === 1 ? "o" : "i"} della pratica…`); for (const d of docs) parti.push({ inline_data: { mime_type: d.mime, data: await b64(d.blob) } }); }
      if (opz.video) { passo("Guardo il video…"); parti.push({ file_data: { file_uri: opz.video } }); }
      if (opz.immagine) parti.push({ inline_data: { mime_type: opz.immagine.mime, data: opz.immagine.data } });
      const domanda = (opz.scaletta ? "PRIMA DI SCRIVERE IL DOCUMENTO prepara SOLO LA SCALETTA (non scrivere il documento):\n- titolo del documento;\n- sezioni numerate, per ognuna 1-2 righe di cosa conterrà;\n- in fondo «Dati che mi mancano:» con l'elenco puntato (o «nessuno»).\nBreve, adatta al telefono. Il documento da preparare è questo:\n" : "") + (az ? `${az[1]}${opz.extra ? "\n\n" + opz.extra : ""}${testo ? "\nIndicazioni dell'utente: " + testo : ""}${az[0].includes("Controlla") && !docs.length ? "\n(Nessun documento allegato: dillo e spiega cosa allegare.)" : ""}` : testo + (opz.extra ? "\n\n" + opz.extra : ""));
      const chi = opz.fig || A.fig; ultimaQ = testo || mostra;
      const hitC = opz.cache && opz.sostituisci == null ? cacheGet(opz.cache) : null; 
      { const pn = pratica(pid); if (pn && pn.notaNorme) setTimeout(() => { delete pn.notaNorme; salvaLista(); }, 0); }
      const tIniz = Date.now(); const cr = {}; const r = hitC ? { testo: hitC.t, modello: "risposta salvata", trovati: { news: [], atti: [], bandi: [] } } : await rispondi(domanda, { corsiaRef: cr, fig: chi, parti, chatD: uMsg && uMsg.d, lungo: docAz && !opz.scaletta, senzaStoria: !!opz.revisione, sistema: opz.revisione ? sistemaRevisore(pid, opz.revisione) : undefined, conNorme: !!opz.revisione, web: !!opz.web, webFacoltativo: !!opz.webFacoltativo, queryWeb: opz.queryWeb, istr: (pratica(pid) || {}).corso && !az && !opz.revisione ? istrCorso(pratica(pid)) : opz.cliente && !az ? ISTR_CLIENTE : az && opz.scaletta ? "Rispondi solo con la scaletta richiesta, in italiano semplice." : az && !docAz ? "Rispondi in modo chiaro e pratico, seguendo esattamente il formato richiesto." : az ? "Produci il testo completo e definitivo, pronto da copiare. Dove mancano dati usa segnaposto tra parentesi quadre, es. [nome committente]. Scrivi SOLO il documento, senza frasi di presentazione prima. Dopo il documento vai a capo e scrivi una riga «NOTA PER TE:» seguita da 2-4 righe brevi e parlate con cosa completare e verificare." : "", cerca: (testo || "") + " " + ((pratica(pid) || {}).note || "") + " " + (az ? az[0] : "") });
      const M = msgsDi(pid);
      if (uMsg) { delete uMsg.att; delete uMsg.nr; uMsg.doc = docs.length || undefined; uMsg.a = chi; if (!M.includes(uMsg)) M.push(uMsg); }
      if (A.aperta === pid && !opz.inCoda) { if (mo) A.modulo = null; A.ptab = "chat"; } else if (A.aperta === pid) { if (mo && A.modulo === opz.modulo) A.modulo = null; } else if (docAz && !opz.scaletta) A.avviso = { t: `📄 Pronto: ${az[0].replace(/^\S+\s/, "")}`, pid, quando: Date.now() };
      if (opz.cache && !hitC && r.testo) cachePut(opz.cache, r.testo);
      r.testo = normTag(r.testo); // righe-comando scritte storte dalle IA gratuite («- **COMPITO**: …») diventano leggibili
      const ec = estraiCoinv(r.testo); r.testo = ec.testo;
      if (hitC) r.testo += `\n\n♻️ _Risposta già pronta dal ${new Date(hitC.d).toLocaleDateString("it-IT")}: non ha consumato domande._`;
      if (!opz.intervento && get("ass_auto", true) && puoFig(chi, "auto") && !get("ass_riservato", false) && (ec.c.length || !az)) { if (entrano()) ec.c.forEach((c) => (c.fatto = true)); autoC = { coda: ec.c.slice(), chi, domanda: testo || mostra, regia: !az }; }
      if (opz.quadro || opz.compiti) { const pq = pratica(pid), comp = []; r.testo = r.testo.replace(/^\s*\**COMPITO:?\**\s*([a-z_]+)\s*\|\s*([^|\n]+?)\s*(?:\|\s*(.+))?$/gim, (x, id, t2, q) => { comp.push({ cr: Date.now(), fig: FIGURE.some((f) => f.id === id.toLowerCase()) ? id.toLowerCase() : "", t: t2.trim().slice(0, 160), q: (q || "").trim().slice(0, 60), ok: false }); return ""; }).trim(); if (comp.length && pq) { pq.compiti = [...(pq.compiti || []), ...comp]; r.testo += `\n\n**${comp.length} compiti** aggiunti nella scheda ✅ Compiti.`; } }
      { const pp = pratica(pid); if (pp) { pp.team = [...new Set([...(pp.team || []), chi])]; if (docAz && !opz.scaletta && opz.azione !== "ricerca" && opz.azione !== "sintesi") setTimeout(() => funzionarioPresto(pp), 0); } }
      if (opz.azione === "lezioni") { const pl = pratica(pid), nuove = []; r.testo.replace(/^\s*\**LEZIONE:?\**\s*(.+)$/gim, (x, t2) => { nuove.push({ t: t2.trim().slice(0, 240), fig: chi, team: (pl && pl.team) || [], d: Date.now(), pid }); return x; }); if (nuove.length) { put("ass_lezioni", [...get("ass_lezioni", []).filter((x) => x.pid !== pid), ...nuove].slice(-150)); r.testo += `\n\n📚 **${nuove.length} lezioni** salvate nell'esperienza dello studio: i colleghi le useranno nelle pratiche simili.`; } }
      let apri; if (opz.azione === "quale") { apri = []; r.testo = r.testo.replace(/^\s*\**APRI:?\**\s*(modello|calcolo|strumento)\s*\|\s*([a-z0-9_]+)\s*(?:\|\s*(.+))?$/gim, (x, tp, id, pq) => { tp = tp.toLowerCase(); id = id.toLowerCase(); const ok = tp === "modello" ? MOD()[id] && MOD()[id].sez : tp === "calcolo" ? ((window.CALCOLI || {}).CALC || []).some((c) => c.id === id) : AZIONI[id] && id !== "quale"; if (ok) apri.push({ tp, id, pq: (pq || "").trim().slice(0, 140) }); return ""; }).trim(); }
      if (opz.azione === "decisioni") { const pd = pratica(pid), dec = []; r.testo = r.testo.replace(/^\s*\**DECISIONE:?\**\s*([^|\n]+?)\s*\|\s*([^|\n]+?)\s*(?:\|\s*([^|\n]*?))?\s*(?:\|\s*(.*))?$/gim, (x, chi2, t2, inf, bl) => { const id = chi2.trim().toLowerCase(); dec.push({ chi: FIGURE.some((f) => f.id === id) ? id : "cliente", t: t2.trim().slice(0, 200), info: (inf || "").trim().slice(0, 200), blocca: (bl || "").trim().slice(0, 160), ok: false }); return ""; }).trim(); if (dec.length && pd) { pd.decisioni = dec; salvaLista(); r.testo += `\n\n🗺️ **${dec.length} decisioni** in ordine nella scheda ✅ Compiti: si affrontano una alla volta.`; } }
      { const pc = pratica(pid); if (pc && pc.corso) { const T = [], AP = []; r.testo = r.testo.replace(/^\s*\**TAPPA:?\**\s*(\d+)\s*\|\s*([^|\n]+?)\s*\|\s*(fatto|ora|dopo)\b.*$/gim, (x, n, t2, st) => { T.push({ n: +n, t: t2.trim().slice(0, 90), s: st.toLowerCase() }); return ""; }).replace(/^\s*\**APPRESO:?\**\s*([^|\n]+?)\s*(?:\|\s*(.+))?$/gim, (x, t2, fo) => { AP.push({ t: t2.trim().slice(0, 220), fonte: (fo || "").trim().slice(0, 140) }); return ""; }).trim();
        if (T.length) pc.corso.tappe = T.sort((a, b) => a.n - b.n).slice(0, 15);
        if (AP.length) { const L = get("ass_appreso", []); AP.forEach((x) => { if (!L.some((y) => y.pid === pid && y.t === x.t)) L.push({ ...x, arg: pc.corso.arg, fig: chi, pid, d: Date.now() }); }); put("ass_appreso", L.slice(-300)); r.testo += `\n\n🧠 **Imparato:** ${AP.map((x) => x.t).join("; ")}`; }
        if (T.length || AP.length) salvaLista(); } }
      const calc = []; r.testo = r.testo.replace(/^\s*\**CALCOLO:?\**\s*([a-z0-9_]+)\s*\|?\s*(.*)$/gim, (x, id, args) => { const k = eseguiCalcolo(id.toLowerCase(), args); if (k) calc.push(k); return ""; }).trim();
      const docProp = []; r.testo = r.testo.replace(/^\s*\**DOCUMENTO:?\**\s*([a-z0-9_]+).*$/gim, (x, id) => { if (MOD()[id.toLowerCase()] && MOD()[id.toLowerCase()].sez) docProp.push(id.toLowerCase()); return ""; }).trim();
      { const pf = pratica(pid), nuovi = [], perCli = []; r.testo = r.testo.replace(/^[ \t]*(?:[-*•][ \t]*)?\**[ \t]*(FATT[OI](?: (?:DEL )?CLIENTE)?[ \t]*\**[ \t]*:?|[Ff]att[oi](?: (?:del )?cliente)?[ \t]*\**[ \t]*:)\**[ \t]*(.+)$/gm, (x, et, t2) => { t2 = t2.replace(/\*+$/, "").trim(); if (t2.length > 2) (/cliente/i.test(et) ? perCli : nuovi).push(t2.slice(0, 200)); return ""; }).trim();
        if (pf && nuovi.length) { pf.fatti = pf.fatti || []; nuovi.forEach((t2) => { if (!pf.fatti.some((y) => y.t.toLowerCase() === t2.toLowerCase())) pf.fatti.push({ t: t2, fig: chi, d: Date.now() }); }); pf.fatti = pf.fatti.slice(-60); salvaLista(); }
        const cf2 = pf && cliente(pf.cliente); if (cf2 && perCli.length) { cf2.profilo = cf2.profilo || []; perCli.forEach((t2) => { if (!cf2.profilo.some((y) => y.t.toLowerCase() === t2.toLowerCase())) cf2.profilo.push({ t: t2, d: Date.now() }); }); cf2.profilo = cf2.profilo.slice(-40); salvaClienti(); } }
      r.testo = estraiCervello(r.testo, chi, pid);
      r.testo = estraiObiettivo(r.testo, pratica(pid), chi);
      { const nc = []; r.testo = r.testo.replace(/^\s*\**NUOVA COMPETENZA:?\**\s*([^|\n]+?)\s*(?:\|\s*(.+))?$/gim, (x, t2, m2) => { nc.push({ id: nuovoId(), fig: chi, t: t2.trim().slice(0, 140), m: (m2 || "").trim().slice(0, 160), da: "chat" }); return ""; }).trim(); if (nc.length) { const L = get("ass_imparare", []); nc.forEach((x) => { if (!L.some((y) => y.t === x.t) && !giaImparata(x)) L.push(x); }); put("ass_imparare", tagliaImparare(L).slice(-200)); r.testo += `\n\n🆕 **Nuova competenza da imparare:** ${nc.map((x) => x.t).join("; ")} (in Accoglienza → Da imparare).`; } }
      if (!docAz) catturaVerifiche(pratica(pid), r.testo, chi);
      let notaDoc; if (docAz && !opz.scaletta) { const mn = /^\s*\**NOTA PER TE:?\**\s*/im.exec(r.testo); if (mn && mn.index > 40) { notaDoc = r.testo.slice(mn.index + mn[0].length).trim().slice(0, 1200); r.testo = r.testo.slice(0, mn.index).trim(); } }
      M.push({ r: "a", fig: chi, corsia: (!hitC && cr.v) || undefined, nota: notaDoc, calc: calc.length ? calc : undefined, verbale: opz.verbale || undefined, sintesi: opz.quadro || undefined, coinv: ec.c.length && !opz.quadro ? ec.c : undefined, intervento: opz.intervento || undefined, wf: (r.web || []).length ? r.web.map((w) => ({ t: w.title, u: w.uri })) : undefined, novita: opz.novita || undefined, liv: opz.livello || undefined, apri: apri && apri.length ? apri : undefined, t: r.testo, mid: opz.scaletta ? undefined : opz.modulo || undefined, doc: docAz && !opz.scaletta, scal: opz.scaletta ? { azione: opz.azione, modulo: opz.modulo, sw: opz.swDoc, swc: opz.swDoc ? testo : undefined } : undefined, az: opz.azione || undefined, sw: opz.swDoc || undefined, swc: opz.swDoc ? testo.slice(0, 80) || undefined : undefined, d: Date.now(), ms: hitC ? 0 : Date.now() - tIniz, rev: opz.revisione ? true : undefined, imp: docAz && !opz.scaletta ? impronta(pratica(pid), { mid: opz.modulo }) : undefined, mod: r.modello, web: r.web, tr: { news: r.trovati.news.map((n) => ({ id: n.id, titolo: n.titolo })), atti: r.trovati.atti.map((a) => ({ titolo: a.titolo, link: a.link })), bandi: r.trovati.bandi.map((b) => ({ titolo: b.titolo, link: b.link })) } });
      if (opz.sostituisci != null && eDoc(M[opz.sostituisci]) && eDoc(M[M.length - 1])) { const old = M[opz.sostituisci], nw = M[M.length - 1]; nw.ver = [...(old.ver || []), { t: old.t, d: old.ed || old.d || Date.now(), perche: "prima della rigenerazione" }].slice(-5); nw.st = old.st === "inviato" ? "bozza" : old.st; M[opz.sostituisci] = { r: "v", k: "nota", t: "🔄 Rigenerato: " + titoloDoc(old).replace(/^\S+\s/, "") + " (la versione precedente è in 🕘 Versioni)", d: Date.now() }; }
      if (opz.revisione && opz.revisione.i != null && M[opz.revisione.i] && eDoc(M[opz.revisione.i])) { M[opz.revisione.i].rivisto = Date.now(); if (/da correggere/i.test(r.testo)) M[opz.revisione.i].st = "rivedere"; }
      // 🔍 doppio controllo automatico sugli avvisi delle novità: una seconda IA diversa ricontrolla norme, importi e scadenze
      { const mm = M[M.length - 1]; const parere = !(opz.novita || opz.doppio) && !get("ass_riservato", false) && serveParere(mm, opz, docAz);
        if (((opz.novita || opz.doppio) || parere) && mm && mm.r === "a" && get("ass_doppio", true) && !/non cambia nulla/i.test(mm.t) && !hitC) {
        // 🔍 secondo parere (v209): la risposta si vede SUBITO, il bollino arriva appena l'altra IA ha finito
        if (parere) { put("ass_p_" + pid, M); aggiorna(); }
        passo(parere ? "🔍 Secondo parere: un'altra IA, diversa da quella che ha risposto, ricontrolla norme, importi e scadenze…" : "🔍 Doppio controllo: una seconda IA, diversa dalla prima, ricontrolla i fatti…");
        try { mm.ctrl = await doppioControllo(mm.t, { fonti: (r.web || []).map((w) => ({ t: w.title, u: w.uri })), queryWeb: opz.queryWeb || (parere ? String(testo || "").slice(0, 150) || undefined : undefined), evita: mm.mod }); }
        catch (e) { if (parere) { A.annullato = false; if (e.message !== "ANNULLATO") mm.ctrl = { esito: "errore", punti: [], d: Date.now() }; } // la risposta c'è già: il secondo parere si può rifare col tasto
          else { if (e.message === "ANNULLATO") throw e; mm.ctrl = { esito: "errore", punti: [], d: Date.now() }; problema("Doppio controllo di un avviso", e); } } } }
      if (M.length > 300) M.splice(0, M.length - 300);
      if (autoC) autoC.idx = M.length - 1;
      { const pq = pratica(pid); if (pq) { if (aggiornaScadenze(pq)) salvaLista();
        // compiti con "entro quando" a parole: data vera per agenda e promemoria
        (pq.compiti || []).forEach((c) => { if (!c.d && c.q) { const d = dataDaTesto(c.q); if (d) c.d = new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); } });
        // documento proposto: dall'assistente o perché i dati sono quasi completi
        if (!opz.modulo && !opz.intervento) { pq.proposti = pq.proposti || []; const giaFatti = M.filter((m) => m.mid).map((m) => m.mid);
          const cand = [...docProp, ...docInCorso(pq).filter((d) => parseInt(d.pc) >= 60).map((d) => d.mid)].find((mid) => !pq.proposti.includes(mid) && !giaFatti.includes(mid));
          if (cand) { pq.proposti.push(cand); M.push({ r: "a", fig: chi, req: { tipo: "doc", stato: "attesa", fig: chi, mid: cand }, t: `📄 ${nomeFig(chi)}: «Ho i dati per ${MOD()[cand].nome} (compilato ${completezza(pq, cand) || "0%"}). Lo preparo?»`, d: Date.now() + 1 }); }
        }
        salvaLista(); } }
      put("ass_p_" + pid, M);
      if (vocAuto() && A.aperta === pid) { const fx = FIGURE.find((x) => x.id === chi) || {}; leggi((docAz && !opz.scaletta ? `Ho preparato: ${az[0].replace(/^\S+\s/, "")}. Lo trovi nel Faldone, pronto da leggere, modificare o scaricare.${notaDoc ? " " + notaDoc : ""}` : compila(r.testo, pid, opz.modulo)), pid + ":" + (M.length - 1), chi); }
      const p = pratica(pid); if (p) { p.agg = Date.now(); p.n = M.length; p.ult = testo; salvaLista(); }
      A.scorri = true;
    } catch (e) {
      if (uMsg) { const M1 = msgsDi(pid), k1 = M1.indexOf(uMsg); delete uMsg.att;
        if (e.message === "ANNULLATO") { if (k1 >= 0) M1.splice(k1, 1); }
        else { uMsg.nr = true; if (opz.cliente) uMsg.cli = true; if (opz.azione || opz.modulo || opz.swDoc) uMsg.nrp = true; if (k1 < 0) M1.push(uMsg); }
        put("ass_p_" + pid, M1); }
      if (A.aperta === pid && (!uMsg || e.message === "ANNULLATO") && !opz.nascondi && !String(A.bozza || "").trim()) A.bozza = testo;
      A.errore = e.message === "CHIAVE" ? "Google non accetta la chiave. Controlla di averla copiata intera; se è appena creata aspetta 1-2 minuti e riprova." :
        e.message === "ANNULLATO" ? "" :
        e.message === "TEMPO" ? "Google non ha risposto in tempo. Riprova (a volte il servizio gratuito è lento)." :
        e.stato === 429 ? (riserve() ? "Limite gratuito raggiunto su Google e anche sulle IA di riserva: riprova tra qualche minuto (o domani)." : "Hai raggiunto il limite gratuito di Google per ora: riprova tra qualche minuto (o domani). Per non restare a piedi aggiungi un'IA di riserva (OpenRouter o Groq) dalle impostazioni ⚙️.") :
        /Failed to fetch|NetworkError/i.test(e.message) ? "Nessuna connessione: riprova quando sei online." : /nessuna risposta/i.test(e.message) ? "In questo momento nessuna IA ha risposto (limiti gratuiti o rete)." : "Errore: " + e.message;
      if (A.errore && uMsg && e.message !== "ANNULLATO") A.errore += " Il tuo messaggio è salvato nella pratica: tocca 🔁 Riprova sotto il messaggio quando vuoi.";
      if (e.message === "CHIAVE") A.impost = true;
    }
    if (A.chatCorrente && A.chatCorrente.affidato) h24ChatPresa(A.chatCorrente); // l'app ha finito da sola: all'ufficio non serve più
    A.chatCorrente = null;
    A.attesa = false; A.inPratica = null; A.docInCorso = null; A.lavoro = null;
    aggiorna(); if (A.aperta === pid) vaiUltimo();
    if (testo && !opz.nascondi && !opz.modulo && !opz.azione && !opz.swDoc && !A.errore) programmaUfficio(pid);
    if (!A.errore) { const pt = pratica(pid); if (pt && pt.titNuova && !pt.titAuto && !pt.titMan) setTimeout(() => titolaPratica(pid), 1500); }
    if (!A.errore && !opz.nascondi) setTimeout(() => stratiPratica(pid), 6000); // 🧱 memoria a strati: riassume i pezzi vecchi delle pratiche lunghe
    if (autoC && !A.annullato && A.aperta === pid && !A.errore) {
      const da = FIGURE.find((x) => x.id === autoC.chi), fatti = [autoC.chi], ok = (id) => FIGURE.some((f) => f.id === id) && id !== autoC.chi;
      if (autoC.regia) {
        let dec = null;
        A.attesa = true; A.inPratica = pid; A.inCorso = "🧭 La regia dello studio analizza il caso"; A.docInCorso = null; passo("Guardo se serve un collega o c'è un vantaggio per il cliente…"); aggiorna();
        try {
          const elenco = FIGURE.filter((x) => x.id !== autoC.chi).map((x) => `${x.id}: ${x.nome} (${x.comp || ""})`).join("\n");
          const rr = await rispondi(`Domanda dell'utente: ${autoC.domanda}\nHa risposto per primo: ${da.nome}.${autoC.coda.length ? "\nColleghi che ha suggerito: " + autoC.coda.map((h) => `${h.id} (${h.m})`).join("; ") : ""}`, { leggero: true, sistema: `Sei la REGIA di uno studio multidisciplinare in provincia di Caserta. Analizza il caso e la risposta già data e decidi quali altri professionisti devono intervenire ADESSO e quali servono PIÙ AVANTI nella procedura. Coinvolgi solo chi serve davvero per portare a termine la pratica correttamente (es. l'avvocato solo se ci sono liti, contestazioni, contratti o rischi legali; il notaio solo se serve un atto notarile). Cerca anche opportunità per far risparmiare il cliente, fargli guadagnare di più o fare prima (bonus, agevolazioni, procedure semplificate, scadenze da sfruttare) e affida la verifica al professionista giusto.\nProfessionisti disponibili:\n${elenco}\nRispondi SOLO con JSON valido: {"subito":[{"id":"...","domanda":"domanda precisa al collega, max 30 parole"}],"dopo":[{"id":"...","quando":"in quale fase servirà, max 12 parole"}],"opportunita":"PROPOSTA concreta per il cliente scritta come consiglio deciso (cosa conviene fare e perché: risparmio, guadagno, tempo; max 30 parole) oppure stringa vuota","opp_chi":"id del professionista che la sviluppa"}. Al massimo 3 elementi in "subito" e 3 in "dopo". Se non serve nessuno lascia le liste vuote.` });
          dec = jsonOk(rr.testo);
        } catch (e) { dec = null; }
        A.attesa = false; A.inPratica = null;
        if (dec) {
          const sub = (dec.subito || []).filter((x) => x && ok(x.id)).slice(0, 3), dopo = (dec.dopo || []).filter((x) => x && ok(x.id) && !sub.some((y) => y.id === x.id)).slice(0, 3);
          autoC.coda = sub.map((x) => ({ id: x.id, m: String(x.domanda || "").slice(0, 220) }));
          autoC.opp = String(dec.opportunita || "").slice(0, 300);
          const Mm = msgsDi(pid), main = Mm[autoC.idx];
          const piuAvanti = dopo.map((x) => ({ id: x.id, m: "Più avanti: " + String(x.quando || "").slice(0, 120) }));
          // v206 REGOLA 2: i colleghi non entrano più da soli; sotto la risposta compare «Chiedi anche a…» e decidi tu
          if (main && !entrano()) { const gia = (main.coinv || []).filter((c) => !/^Più avanti/.test(c.m || "")); main.coinv = [...gia, ...autoC.coda.filter((c) => !gia.some((y) => y.id === c.id)), ...piuAvanti].slice(0, 6); autoC.coda = []; if (autoC.opp) main.opp = autoC.opp; put("ass_p_" + pid, Mm); }
          else if (main) { main.coinv = piuAvanti; if (autoC.opp) main.opp = autoC.opp; put("ass_p_" + pid, Mm); }
          // 💡 l'opportunità non resta un'etichetta da interpretare: il tecnico giusto la sviluppa DA SOLO come proposta concreta (scelta di Francesco, 6/12)
          if (autoC.opp) { const of = ok(dec.opp_chi) || dec.opp_chi === autoC.chi ? dec.opp_chi : autoC.chi; if (main) { main.oppChi = of; put("ass_p_" + pid, Mm); } if (entrano() && get("ass_proposte", true)) autoC.propo = { fig: of, t: autoC.opp }; }
        }
        aggiorna();
      }
      // i colleghi non entrano da soli: chiedono il permesso, uno alla volta
      const pg = pratica(pid);
      if (pg && autoC.coda.length && entrano()) {
        pg.giro = { coda: autoC.coda.filter((c, k, L) => ok(c.id) && L.findIndex((y) => y.id === c.id) === k).slice(0, 3).map((c) => ({ id: c.id, m: c.m, da: c.da || autoC.chi })), entrati: 0, chi: autoC.chi, domanda: autoC.domanda, opp: autoC.opp || "" };
        salvaLista(); mostraIngresso(pid);
      }
      A.fig = autoC.chi; aggiorna();
      if (autoC.propo && haIA()) invia(promptProposta(autoC.propo.t), { pid, fig: autoC.propo.fig, nascondi: true, intervento: "💡 proposta dello studio, di sua iniziativa", web: true, webFacoltativo: true });
    }
    prossimoInCoda();
  }
  // v206: con «Colleghi da soli: no» (predefinito) i colleghi e la proposta partono solo se li tocchi; «sì» = come prima (entrano uno dopo l'altro)
  function entrano() { return get("ass_entrano", false); }
  const puoFig = (fig, az) => !(window.Registro && window.Registro.puo) || window.Registro.puo(fig, az); // v419: permessi per singolo tecnico (registro.js)
  function promptProposta(t) { return `La regia dello studio ha visto questa opportunità per il cliente: «${t}».\nSviluppala TU, di tua iniziativa, come PROPOSTA CONCRETA al titolare (non chiedergli se la vuole, non lasciarla in sospeso): 1) 👉 cosa ti consiglio di fare e perché conviene per raggiungere l'obiettivo del cliente; 2) quanto si risparmia o si guadagna (stima con cifre) e in quanto tempo; 3) requisiti, scadenze e rischi da evitare, con la fonte verificata; 4) il primo passo che faccio io adesso. Se dopo la verifica l'opportunità non regge, dillo in una riga e proponi l'alternativa migliore. Massimo 180 parole, frasi brevi, niente premesse.`; }
  A.coda = A.coda || [];
  function prossimoInCoda() { if (!A.attesa && A.coda.length) { const j = A.coda.shift(); aggiorna(); setTimeout(() => invia(j.testo, j.opz), 250); } }
  function etichettaLavoro(testo, opz) { return opz.swDoc ? "🧰 " + opz.swDoc : opz.azione && AZIONI[opz.azione] ? AZIONI[opz.azione][0] : opz.modulo && MOD()[opz.modulo] ? "📄 " + MOD()[opz.modulo].nome : opz.revisione ? "🐟 Revisione" : "💬 " + String(testo || "").slice(0, 60); }
  // ---------- voce: ascolta le risposte e detta le domande (gratis, funzioni del telefono) ----------
  const V = { on: get("ass_voce", true), parla: null, rec: null, coda: [], occupato: false, src: null, ctx: null, gen: 0, fronte: {}, noti: {}, recenti: new Set(), mano: 0, libere: get("ass_mani_libere", false), libPausa: false };
  // impostazioni voce: motore (auto = Gemini finché c'è quota, poi telefono), voce Gemini, voce del telefono, velocità, voci diverse per professionista
  const VI = () => Object.assign({ motore: "auto", gvoce: "Charon", tvoce: "", vel: 1, diverse: true }, get("ass_vimp", {}));
  const GVOCI = [["Charon", "Charon · maschile, informativa"], ["Kore", "Kore · femminile, decisa"], ["Iapetus", "Iapetus · maschile, chiara"], ["Sulafat", "Sulafat · femminile, calda"], ["Achird", "Achird · maschile, cordiale"], ["Aoede", "Aoede · femminile, leggera"], ["Orus", "Orus · maschile, ferma"], ["Schedar", "Schedar · equilibrata"]];
  const VOCE_FIG = { agronomo: "Iapetus", energia: "Achird", condominio: "Sulafat", acustica: "Charon", archeologo: "Aoede", antincendio: "Orus", digitale: "Kore", valutatore: "Schedar", geologo: "Orus", ingegnere: "Charon", architetto: "Sulafat", geometra: "Iapetus", perito: "Orus", sicurezza: "Achird", avvocato: "Kore", notaio: "Schedar", commercialista: "Aoede", caf: "Sulafat", lavoro: "Iapetus", medico: "Kore", costruttore: "Orus", privacy: "Achird", qualita: "Schedar", ambiente: "Charon", broker: "Aoede", finanza: "Achird", patrimonio: "Schedar", mutui: "Iapetus", immobiliare: "Sulafat", azienda: "Charon" };
  const pulisciVoce = (t) => String(t || "").replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, "").replace(/```[\s\S]*?```/g, " ").replace(/\s?\[[NAB]\d+\]/g, "").replace(/https?:\/\/\S+/g, "").replace(/\{\{[^}]+\}\}/g, "")
    .replace(/^\s*#+\s*(.+)$/gm, "$1.").replace(/^\s*[-•*]\s+(.+?)\s*$/gm, "$1;").replace(/^\s*(\d+)[.)]\s+(.+?)\s*$/gm, "$1) $2.").replace(/\n{2,}/g, ". ").replace(/[*_>`|#]+/g, " ")
    .replace(/\bartt?\.\s/gi, "articolo ").replace(/\bcomma\s(\d)/gi, "comma $1").replace(/\bD\.\s?Lgs\.?/g, "decreto legislativo").replace(/\bD\.\s?P\.\s?R\.?/g, "D P R").replace(/\bD\.\s?M\.?/g, "decreto ministeriale").replace(/\bL\.\s?(\d)/g, "legge $1").replace(/\bc\.c\./g, "codice civile").replace(/\bc\.p\.c\./g, "codice di procedura civile")
    .replace(/\bes\.\s/gi, "per esempio ").replace(/\bn\.\s?(\d)/gi, "numero $1").replace(/\bpag\.\s/gi, "pagina ").replace(/\becc\.?/gi, "eccetera").replace(/\bm²|\bmq\b/g, " metri quadri").replace(/\bm³|\bmc\b/g, " metri cubi").replace(/\bkW\b/g, " chilowatt").replace(/%/g, " per cento").replace(/€\s?(\d{1,3}(?:\.\d{3})*(?:,\d+)?)/g, "$1 euro").replace(/€/g, " euro").replace(/\s*→\s*/g, ", poi ").replace(/([a-zà-ù])\s*\/\s*([a-zà-ù])/gi, "$1 o $2").replace(/(\d+)\/(\d{4})\b/g, "$1 del $2")
    .replace(/\s+([;:.,])/g, "$1").replace(/([.;])\s*[.;]+/g, "$1").replace(/\s+/g, " ").trim();
  function voceIt() {
    if (!("speechSynthesis" in window)) return null;
    const vs = speechSynthesis.getVoices().filter((v) => /^it/i.test(v.lang)), scelta = VI().tvoce;
    return vs.find((v) => v.name === scelta) || vs.find((v) => /natural|neural|enhanced|premium|wavenet/i.test(v.name)) || vs.find((v) => /google/i.test(v.name) && !v.localService) || vs.find((v) => /google|samsung/i.test(v.name)) || vs[0] || null;
  }
  // voce di Gemini (naturale, con tono): piano gratuito limitato, poi si passa al telefono
  async function modelloTTS(key) {
    const c = get("ass_ttsmod", null); if (c && Date.now() - c.t < 7 * 864e5) return c.m;
    let m = "gemini-2.5-flash-preview-tts";
    try { let r = await conTempo(`${API}/models?pageSize=200&key=${encodeURIComponent(key)}`, {}, 15000); if (r.status === 401 || r.status === 403) r = await conTempo(`${API}/models?pageSize=200`, { headers: { "x-goog-api-key": key } }, 15000);
      const d = await r.json(); const L = (d.models || []).map((x) => x.name.replace("models/", "")).filter((n) => /tts/.test(n) && /flash/.test(n) && !/pro/.test(n)).sort((a, b) => parseFloat((b.match(/gemini-(\d+(?:\.\d+)?)/) || [0, 0])[1]) - parseFloat((a.match(/gemini-(\d+(?:\.\d+)?)/) || [0, 0])[1]));
      if (L.length) m = L[0]; } catch (e) {}
    put("ass_ttsmod", { m, t: Date.now() }); return m;
  }
  const domaniNove = () => { const d = new Date(); d.setDate(d.getDate() + (d.getHours() >= 9 ? 1 : 0)); d.setHours(9, 5, 0, 0); return d.getTime(); };
  // ---------- AUDIO PULITO ----------
  // La voce di Google a volte aggiunge in fondo un fruscio o un «trtrt» (bug noto dei modelli TTS di Gemini).
  // Si taglia dalla fine tutto quello che non è voce: le vocali sono periodiche (si ripetono a ogni battito della voce),
  // il fruscio no. In italiano le parole finiscono quasi sempre in vocale, quindi il taglio non mangia il messaggio.
  function pulisciAudio(f, rate) {
    const n = f.length, fr = Math.round(rate * 0.03), lmin = Math.round(rate / 400), lmax = Math.round(rate / 70);
    const voce = (a) => {
      let e = 0, z = 0; for (let k = a; k < a + fr; k++) { e += f[k] * f[k]; if (k > a && (f[k] >= 0) !== (f[k - 1] >= 0)) z++; }
      if (Math.sqrt(e / fr) < 0.012 || z / fr > 0.2) return false;
      for (let l = lmin; l <= lmax; l += 2) { let c = 0, e2 = 0; for (let k = a; k < a + fr; k++) { c += f[k] * f[k + l]; e2 += f[k + l] * f[k + l]; } if (c / Math.sqrt(e * e2 + 1e-12) > 0.6) return true; }
      return false;
    };
    let tot = n, ultima = -1;
    for (let a = n - fr - lmax - 1, lim = Math.max(0, n - Math.round(rate * 4)); a >= lim; a -= fr) if (voce(a)) { ultima = a + fr; break; }
    if (ultima > 0 && n - ultima > rate * 0.1) tot = Math.min(n, ultima + Math.round(rate * 0.08));
    while (tot > 0 && Math.abs(f[tot - 1]) < 0.004) tot--; // silenzio in coda
    tot = Math.min(n, tot + Math.round(rate * 0.1));
    const fd = Math.min(Math.round(rate * 0.12), tot >> 1), out = new Float32Array(tot + Math.round(rate * 0.25)); out.set(f.subarray(0, tot)); /* dissolvenza lunga + 0,25 s di silenzio: niente «crac» alla fine */ // dissolvenza: niente «tic» all'inizio e alla fine
    for (let k = 0; k < fd; k++) { const g = Math.sin((k / fd) * Math.PI / 2); out[k] *= g; out[tot - 1 - k] *= g; }
    return out;
  }
  window._pulisciAudio = pulisciAudio;
  async function audioGemini(testo, fig) {
    const key = get(K.key, ""), imp = VI(); if (!key || imp.motore !== "auto" || get("ass_tts_skip", 0) > Date.now()) return null;
    const pul = pulisciVoce(maschera(testo, A.aperta).replace(/\[nome\]|\{\{CLIENTE\.NOME\}\}/g, "il cliente").replace(/\[codice fiscale\]|\[telefono\]|\[email\]|\[data di nascita\]/g, "")); if (!pul || pul.length > 3500) return null; // a Google non arrivano nomi, codici fiscali, telefoni
    const voce = imp.diverse && VOCE_FIG[fig] ? VOCE_FIG[fig] : imp.gvoce;
    try {
      const d = await chiama(key, await modelloTTS(key), { contents: [{ parts: [{ text: pul }] }], generationConfig: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voce } } } } });
      const part = (((d.candidates || [])[0] || {}).content || {}).parts || [], dato = (part.find((p) => p.inlineData || p.inline_data) || {});
      const inl = dato.inlineData || dato.inline_data; if (!inl || !inl.data) return null;
      const rate = +((/rate=(\d+)/.exec(inl.mimeType || inl.mime_type || "") || [0, 24000])[1]);
      const bin = atob(inl.data), n = bin.length >> 1, f32 = new Float32Array(n);
      for (let k = 0; k < n; k++) { let x = bin.charCodeAt(2 * k) | (bin.charCodeAt(2 * k + 1) << 8); if (x >= 32768) x -= 65536; f32[k] = x / 32768; }
      return { f32: pulisciAudio(f32, rate), rate };

    } catch (e) { if (e.stato === 429 || e.stato === 403 || e.stato === 404 || e.stato === 400) put("ass_tts_skip", e.stato === 429 ? domaniNove() : Date.now() + 864e5); return null; }
  }
  // ---------- LETTORE: una frase alla volta, con segno, pausa/riprendi, si ferma se esci dalla chat ----------
  // L = lettura in corso: { x:{testo,id,fig}, pid, mi, u:[{t,riga}], k, modo:"tel"|"gem", stato:"play"|"pausa"|"prep", tok, fine(), gem:{buf,pos,t0,src,dur,cum} }
  let L = null;
  const normT = (s) => String(s || "").toLowerCase().replace(/\{\{[^}]+\}\}/g, " ").replace(/[*_#>`\[\]()|]+/g, " ").replace(/^\s*(?:[-•]|\d+[.)])\s+/, "").replace(/[^a-zà-ÿ0-9]+/g, " ").trim();
  function unita(testo) {
    const out = [];
    String(testo || "").split(/\n+/).forEach((riga) => { const r = riga.trim(); if (!r) return;
      const fr = (r.match(/[^.!?;]+(?:[.!?;]+|$)\s*/g) || [r]).reduce((a, x) => { const l = a[a.length - 1]; if (l !== undefined && (l + x).length < 180) a[a.length - 1] = l + x; else a.push(x); return a; }, []);
      fr.forEach((f) => { const v = pulisciVoce(f); if (v.replace(/[^\wà-ÿ]/g, "").length > 1) out.push({ t: v, riga: r }); }); });
    return out;
  }
  // il blocco (paragrafo, punto dell'elenco) del messaggio che si sta leggendo
  function bloccoDi(u) {
    if (!L || L.mi == null || A.aperta !== L.pid || document.body.dataset.tab !== "studio") return null;
    const bub = document.querySelector(`#studio-box .ass-a[data-mi="${L.mi}"]`); if (!bub) return null;
    const n = normT(u.riga), keys = [n.slice(0, 26), n.slice(-26)].filter((k) => k.length > 6);
    const els = [...bub.querySelectorAll("p,li,h1,h2,h3,h4,h5,td,blockquote")].filter((e) => !e.querySelector("p,li"));
    return els.find((e) => { const z = normT(e.textContent); return keys.some((k) => z.includes(k)); }) || null;
  }
  function segna(scorri = true) {
    document.querySelectorAll("#studio-box .ass-leggo").forEach((e) => e.classList.remove("ass-leggo"));
    if (!L || !L.u.length) return; const u = L.u[Math.min(L.k, L.u.length - 1)], el = bloccoDi(u);
    const bar = $("#ass-lbar"); if (bar) { const t = bar.querySelector(".ass-lbar-t"), pr = bar.querySelector(".ass-lbar-p i"), pl = bar.querySelector("[data-ass-lplay]"); if (t) t.textContent = L.stato === "pausa" ? "⏸ In pausa" : L.stato === "prep" ? "⏳ Preparo la voce" : "🔊 Leggo"; if (pr) pr.style.width = Math.round((L.k / Math.max(1, L.u.length)) * 100) + "%"; if (pl) { pl.textContent = L.stato === "pausa" ? "▶️" : "⏸"; pl.setAttribute("aria-label", L.stato === "pausa" ? "Riprendi" : "Pausa"); } }
    { const vn = document.querySelector(`#studio-box .ass-a[data-mi="${L.mi}"] .ass-vn`); if (vn) { const ii = vn.querySelector("i"), bb = vn.querySelector(".ass-vn-b"); vn.classList.add("qui"); if (ii) ii.style.width = Math.round((L.k / Math.max(1, L.u.length)) * 100) + "%"; if (bb) bb.textContent = L.stato === "pausa" ? "▶" : "⏸"; } }
    if (!el) return; el.classList.add("ass-leggo");
    if (scorri && L.stato === "play" && Date.now() - V.mano > 6000) { const r = el.getBoundingClientRect(), basso = window.innerHeight - 190; if (r.top < altoLettore() || r.bottom > basso) el.scrollIntoView({ block: "center", behavior: "smooth" }); }
  }
  // ---------- IL LETTORE IN ALTO (come gli audio di WhatsApp): chi parla, chi l'ha chiamato, chi aspetta ----------
  // sta fuori dalla scheda (che ha un'animazione) così resta davvero fermo in alto mentre scorri
  function lettoreInAlto() { let d = document.getElementById("ass-lettore"); if (!d) { d = document.createElement("div"); d.id = "ass-lettore"; document.body.appendChild(d); } const c = d.firstElementChild; d.innerHTML = barraLettura(); if (c && d.firstElementChild) d.firstElementChild.style.animation = "none"; } // l'entrata animata solo la prima volta
  function barraLettura() {
    // v206 REGOLA 3: niente riquadro grande. Solo mentre un audio suona (o è in pausa) c'è una striscia sottile: chi parla, ⏸/▶, ✕
    const pid = A.aperta; if (!pid || !L || L.pid !== pid) return "";
    const M = msgsDi(pid), m = L.mi != null ? M[L.mi] || {} : {}, f = FIGURE.find((x) => x.id === (L.x.fig || m.fig)) || { ic: "🤖", nome: "Assistente" };
    const chi = m.sintesi ? (m.verbale ? "📝 Verbale" : m.riu ? "🤝 Sintesi della riunione" : "🧭 Quadro finale") : esc(f.nome);
    return `<div class="ass-lbar ass-lbar-mini" id="ass-lbar"><div class="ass-lbar-p"><i style="width:${Math.round((L.k / Math.max(1, L.u.length)) * 100)}%"></i></div><div class="ass-lbar-h"><button class="mini ass-lplay" data-ass-lplay aria-label="${L.stato === "pausa" ? "Riprendi" : "Pausa"}">${L.stato === "pausa" ? "▶️" : "⏸"}</button><span class="ass-lbar-n" data-ass-lvai><b>${f.ic} ${chi}</b><small class="ass-lbar-t">${L.stato === "pausa" ? "⏸ In pausa" : L.stato === "prep" ? "⏳ Preparo la voce" : "🔊 Leggo"}</small></span><button class="mini" data-ass-lstop aria-label="Ferma l'audio">✕</button></div></div>`;
  }
  // voce del telefono: una frase alla volta (così si può mettere in pausa e riprendere dal punto giusto)
  function parlaDa() {
    if (!L || L.stato !== "play" || L.modo !== "tel") return; const tok = ++L.tok;
    if (L.k >= L.u.length) { finisci(); return; }
    if (!("speechSynthesis" in window)) { finisci(); return; }
    const u = new SpeechSynthesisUtterance(L.u[L.k].t), v = voceIt(), vel = VI().vel; u.lang = "it-IT"; if (v) u.voice = v; u.rate = vel;
    let fatto = false; const dopo = () => { if (fatto || !L || tok !== L.tok) return; fatto = true; L.k++; segna(); parlaDa(); };
    u.onend = dopo; u.onerror = (e) => { if (e && (e.error === "interrupted" || e.error === "canceled")) return; dopo(); };
    setTimeout(dopo, (L.u[L.k].t.length * 80) / vel + 3500); // alcuni telefoni non avvisano la fine
    segna(); speechSynthesis.speak(u);
  }
  // voce Gemini: un unico audio, il segno avanza con il tempo
  function gemPlay() {
    const g = L.gem; try { V.ctx = V.ctx || new (window.AudioContext || window.webkitAudioContext)(); if (V.ctx.state === "suspended") V.ctx.resume(); } catch (e) { L.modo = "tel"; parlaDa(); return; }
    const src = V.ctx.createBufferSource(), rate = Math.min(1.25, Math.max(0.85, VI().vel)); src.buffer = g.buf; src.playbackRate.value = rate;
    const gn = V.ctx.createGain(); src.connect(gn); gn.connect(uscitaAudio()); src.gain = gn; avviaMedia();
    const tok = ++L.tok; src.onended = () => { if (L && tok === L.tok && L.stato === "play") finisci(); };
    g.src = src; g.t0 = V.ctx.currentTime; g.rate = rate; V.src = src; src.start(0, Math.min(g.pos, g.dur - 0.05));
  }
  // l'audio passa da un elemento <audio> vero: così a schermo bloccato il telefono lo lascia andare (come una musica)
  function uscitaAudio() {
    try {
      if (!V.dest && V.ctx.createMediaStreamDestination) { V.dest = V.ctx.createMediaStreamDestination(); V.el = new Audio(); V.el.srcObject = V.dest.stream; V.el.setAttribute("playsinline", ""); }
      if (V.dest) return V.dest;
    } catch (e) { V.dest = null; }
    return V.ctx.destination;
  }
  function avviaMedia() {
    try {
      if (V.el) V.el.play().catch(() => {});
      if ("mediaSession" in navigator) {
        navigator.mediaSession.metadata = new MediaMetadata({ title: "Studio: lettura", artist: "Super Agente" });
        navigator.mediaSession.setActionHandler("pause", () => pausaLettura());
        navigator.mediaSession.setActionHandler("play", () => riprendiLettura());
        navigator.mediaSession.setActionHandler("stop", () => zitto());
      }
    } catch (e) {}
  }
  function gemPos() { const g = L && L.gem; if (!g) return 0; return L.stato === "play" && g.src ? g.pos + (V.ctx.currentTime - g.t0) * g.rate : g.pos; }
  function gemFerma() { const g = L && L.gem; if (!g || !g.src) return; g.pos = gemPos(); L.tok++; stopMorbido(g.src); g.src = null; V.src = null; }
  function stopMorbido(src) { try { const t = V.ctx.currentTime; if (src.gain) { src.gain.gain.setValueAtTime(src.gain.gain.value, t); src.gain.gain.linearRampToValueAtTime(0, t + 0.04); } src.stop(t + 0.05); } catch (e) { try { src.stop(); } catch (e2) {} } }
  const kDaPos = (pos) => { const g = L.gem, f = pos / g.dur * g.cum[g.cum.length - 1]; let k = g.cum.findIndex((c) => c > f); return k < 0 ? L.u.length - 1 : k; };
  const posDaK = (k) => { const g = L.gem, tot = g.cum[g.cum.length - 1]; return k <= 0 ? 0 : (g.cum[k - 1] / tot) * g.dur; };
  setInterval(() => { if (L && L.modo === "gem" && L.stato === "play") { const k = kDaPos(gemPos()); if (k !== L.k) { L.k = k; segna(); } } }, 250);
  function finisci() { if (!L) return; const f = L.fine; L = null; segna(false); if (f) f(); if (!V.coda.length && !V.fronte[A.aperta]) { const b = $("#ass-lbar"); if (b) b.remove(); } }
  function riproduci(x, gen) {
    return new Promise(async (ok) => {
      const m = /^(.+):(\d+)$/.exec(x.id || "");
      L = { x, pid: m ? m[1] : A.aperta, mi: m ? +m[2] : null, u: unita(x.testo), k: 0, modo: "tel", stato: V.rec || x.pausa ? "pausa" : "prep", tok: 0, fine: ok };
      if (!L.u.length) { finisci(); return; }
      if (A.aperta === L.pid) { aggiorna(); if (L.mi != null) portaInVista(L.mi); }
      const a = await audioGemini(x.testo, x.fig);
      if (gen !== V.gen || !L || L.x !== x) return ok();
      if (a) { const buf = (() => { try { V.ctx = V.ctx || new (window.AudioContext || window.webkitAudioContext)(); const b = V.ctx.createBuffer(1, a.f32.length, a.rate); b.getChannelData(0).set(a.f32); return b; } catch (e) { return null; } })();
        if (buf) { let s = 0; L.modo = "gem"; L.gem = { buf, pos: 0, dur: buf.duration, cum: L.u.map((u) => (s += u.t.length + 2)) }; } }
      if (L.stato === "prep") L.stato = "play";
      segna(); if (L.stato === "play") L.modo === "gem" ? gemPlay() : parlaDa();
    });
  }
  async function scorriCoda() {
    if (V.occupato) return; V.occupato = true; const gen = V.gen;
    while (V.coda.length && gen === V.gen) { const x = V.coda.shift(); V.parla = x.id; svela(x.id); segnaSentito(x.id); await riproduci(x, gen); if (gen === V.gen && x.catena && !V.coda.length) catenaDopo(x.id); }
    if (gen === V.gen) { V.occupato = false; V.parla = null; svelaTutto(); aggiorna(); }
  }
  function leggi(testo, id, fig, opz = {}) { if (!testo) return; V.coda.push({ testo, id, fig, pausa: !!opz.pausa, catena: !!opz.catena }); V.parla = id; scorriCoda(); }
  // ---------- VOCALI A TOCCO (come WhatsApp): ▶️ su un messaggio, poi continua da solo coi colleghi dopo non ancora ascoltati ----------
  const parlaVoce = (m) => m && m.r === "a" && !m.req && !eDoc(m) && String(m.t || "").trim().length > 0;
  function segnaSentito(id) { const m = /^(.+):(\d+)$/.exec(id || ""); if (!m) return; const M = msgsDi(m[1]), x = M[+m[2]]; if (x && x.r === "a" && !x.sentito) { x.sentito = Date.now(); put("ass_p_" + m[1], M); } }
  function testoVoce(m, pid) { return compila(m.t, pid, m.mid); }
  function ascoltaDa(pid, i) {
    const M = msgsDi(pid), m = M[i]; if (!parlaVoce(m)) return;
    if (inCoda(pid, i)) { if (i + 1 >= M.length) delete V.fronte[pid]; else V.fronte[pid] = i + 1; }
    zitto(true); leggi(testoVoce(m, pid), pid + ":" + i, m.fig || (pratica(pid) || {}).fig, { catena: true });
  }
  function catenaDopo(id) {
    const r = /^(.+):(\d+)$/.exec(id || ""); if (!r) return; const pid = r[1], i = +r[2]; if (A.aperta !== pid) return; const M = msgsDi(pid);
    for (let k = i + 1; k < M.length; k++) {
      const m = M[k]; if (m.r === "u") return; // ti fermi dove hai scritto tu
      if (!parlaVoce(m) || m.sentito) continue;
      if (inCoda(pid, k) || V.recenti.has(pid + ":" + k)) { if (inCoda(pid, k)) { if (k + 1 >= M.length) delete V.fronte[pid]; else V.fronte[pid] = k + 1; } V.coda.push({ testo: testoVoce(m, pid), id: pid + ":" + k, fig: m.fig, catena: true }); }
      return;
    }
  }
  const durata = (t) => { const s = Math.max(3, Math.round(String(t || "").split(/\s+/).length / 2.6)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
  function notaVocale(m, i, pid) {
    if (!V.on || !parlaVoce(m)) return "";
    const qui = L && L.pid === pid && L.mi === i, suona = qui && L.stato !== "pausa", pc = qui ? Math.round((L.k / Math.max(1, L.u.length)) * 100) : m.sentito ? 100 : 0;
    return `<div class="ass-vn${m.sentito ? " vn-sentito" : " vn-nuovo"}${qui ? " qui" : ""}"><button class="ass-vn-b" data-ass-voce="${i}" aria-label="${suona ? "Metti in pausa" : "Ascolta"} il messaggio di ${esc(nomeFig(m.fig))}">${suona ? "⏸" : "▶"}</button><span class="ass-vn-t" aria-hidden="true"><i style="width:${pc}%"></i></span><small class="ass-vn-d">${durata(m.t)}${m.sentito ? " · ✓ ascoltato" : ` · <b aria-hidden="true">●</b> nuovo`}</small></div>`;
  }
  // ---------- UN MESSAGGIO ALLA VOLTA: chi arriva mentre un collega sta ancora parlando aspetta il suo turno ----------
  // V.fronte[pid] = primo messaggio ancora in coda (non mostrato); V.noti[pid] = quanti messaggi avevo già visto
  const idxDi = (id, pid) => { const m = /^(.+):(\d+)$/.exec(id || ""); return m && m[1] === pid ? +m[2] : null; };
  const inCoda = (pid, i) => V.fronte[pid] != null && i >= V.fronte[pid];
  // la voce parte da sola solo se l'hai scelto (o in conversazione continua); altrimenti come i vocali di WhatsApp: tocchi ▶️
  function vocAuto() { return V.on && (get("ass_vauto", false) || V.libere); }
  function deveAspettare(pid, i, M) {
    if (vocAuto()) {
      if (L && L.pid === pid && L.mi != null && L.mi < i) return true;
      return V.coda.some((x) => { const k = idxDi(x.id, pid); return k != null && k < i; });
    }
    // senza voce: dopo la prima risposta, i colleghi aspettano che tocchi «Avanti»
    if (M[i].req && M[i].req.tipo === "doc") return false;
    for (let k = i - 1; k >= 0; k--) { const m = M[k]; if (m.r === "u") return false; if (m.r === "a" && !m.req && !inCoda(pid, k)) return V.recenti.has(pid + ":" + k); } // solo se l'hai appena visto arrivare
    return false;
  }
  function sorveglia(pid) {
    if (!pid) return; const M = msgsDi(pid), n = M.length, prima = V.noti[pid]; V.noti[pid] = n;
    if (V.fronte[pid] != null && V.fronte[pid] >= n) delete V.fronte[pid];
    if (prima == null || n <= prima) return;
    for (let i = prima; i < n; i++) {
      const m = M[i]; if (!m) continue;
      if (m.r === "u") { delete V.fronte[pid]; continue; } // hai scritto tu: si vede tutto
      if (V.fronte[pid] != null || m.r !== "a") continue;
      V.recenti.add(pid + ":" + i); // v206: ogni messaggio si vede subito (niente più «N messaggi in attesa · Avanti»)
    }
  }
  function svela(id) {
    const m = /^(.+):(\d+)$/.exec(id || ""); if (!m) return; const pid = m[1], i = +m[2];
    if (V.fronte[pid] == null || i < V.fronte[pid]) return;
    if (i + 1 >= msgsDi(pid).length) delete V.fronte[pid]; else V.fronte[pid] = i + 1;
  }
  function svelaTutto() { const pid = A.aperta; if (pid && V.fronte[pid] != null) { const i = V.fronte[pid]; delete V.fronte[pid]; if (document.body.dataset.tab === "studio") { aggiorna(); portaInVista(i); } } V.fronte = {}; }
  // senza voce (o con la lettura ferma): «Avanti» mostra il prossimo che aspetta
  function mostraProssimo() {
    const pid = A.aperta; if (!pid || V.fronte[pid] == null) return; const M = msgsDi(pid), da = V.fronte[pid];
    let k = da; while (k < M.length && !(M[k].r === "a" && !M[k].req)) k++; // mostra fino al prossimo che parla, compreso
    if (k + 1 >= M.length) delete V.fronte[pid]; else V.fronte[pid] = k + 1;
    V.recenti.add(pid + ":" + k);
    aggiorna(); portaInVista(da);
  }
  function avanti() {
    if (L) { L.tok++; if (L.modo === "gem" && L.gem && L.gem.src) { try { L.gem.src.stop(); } catch (e) {} L.gem.src = null; V.src = null; } else if ("speechSynthesis" in window) speechSynthesis.cancel(); finisci(); return; }
    mostraProssimo();
  }
  // porta l'inizio del messaggio sotto il lettore, senza strattoni se lo stai già guardando
  function portaInVista(i) {
    setTimeout(() => { if (Date.now() - V.mano < 6000) return; const el = document.querySelector(`#studio-box [data-mi="${i}"]`); if (!el) return; const r = el.getBoundingClientRect(), alto = altoLettore(); if (r.top < alto || r.top > window.innerHeight * 0.55) el.scrollIntoView({ block: "start", behavior: "smooth" }); }, 60);
  }
  const altoLettore = () => { const b = $("#ass-lbar"); return b ? b.getBoundingClientRect().bottom + 8 : 130; };
  ["touchmove", "wheel"].forEach((ev) => window.addEventListener(ev, () => { V.mano = Date.now(); }, { passive: true }));
  // il lettore è "occupato": niente salti in fondo alla chat
  const lettoreAttivo = () => !!A.aperta && ((L && L.pid === A.aperta) || V.fronte[A.aperta] != null);
  function pausaLettura() {
    if (!L || L.stato === "pausa") return; const era = L.stato; L.stato = "pausa";
    if (L.modo === "gem" && era === "play") gemFerma(); else { L.tok++; if ("speechSynthesis" in window) speechSynthesis.cancel(); }
    segna(false);
  }
  function riprendiLettura() {
    if (!L || L.stato !== "pausa") return; L.stato = "play";
    if (L.modo === "gem" && L.gem) gemPlay(); else if (L.modo === "gem") L.stato = "prep"; else parlaDa();
    segna();
  }
  function saltaFrase(d) {
    if (!L) return; const k = Math.max(0, Math.min(L.u.length - 1, L.k + d)), suona = L.stato === "play";
    if (L.modo === "gem" && L.gem) { if (suona) gemFerma(); L.gem.pos = posDaK(k); L.k = k; if (suona) gemPlay(); }
    else { L.tok++; if ("speechSynthesis" in window) speechSynthesis.cancel(); L.k = k; if (suona) parlaDa(); }
    segna();
  }
  function zitto(tieni) {
    V.gen++; V.coda = []; V.occupato = false; V.parla = null;
    if (L) { const f = L.fine; L.tok++; if (L.gem && L.gem.src) { try { L.gem.src.stop(); } catch (e) {} } L = null; if (f) f(); }
    if (V.src) { try { V.src.stop(); } catch (e) {} V.src = null; } if ("speechSynthesis" in window) speechSynthesis.cancel();
    document.querySelectorAll("#studio-box .ass-leggo").forEach((e) => e.classList.remove("ass-leggo"));
    if (!tieni) svelaTutto();
  }
  const parlando = () => V.occupato || ("speechSynthesis" in window && speechSynthesis.speaking);
  // se esci dalla chat (altra pratica, altra sezione, app in secondo piano) la lettura va in pausa: la riprendi quando torni
  function controllaUscita() { if (L && L.stato !== "pausa" && (A.aperta !== L.pid || document.body.dataset.tab !== "studio" || (document.hidden && !(L.modo === "gem" && V.dest)))) { if (L.mi == null) zitto(); else pausaLettura(); } }
  document.addEventListener("visibilitychange", controllaUscita);
  window.pausaVoceStudio = controllaUscita;
  // tasto Indietro dentro lo Studio: un livello alla volta, fino a «Tutte»
  window.indietroStudio = () => {
    if (V.rec) { try { V.rec.stop(); } catch (e) {} return true; }
    if (A.nuova) { A.nuova = false; aggiorna(); return true; }
    if (!A.aperta && A.cerca) { A.cerca = ""; A.cercaTutti = null; aggiorna(); return true; }
    if (A.aperta && (A.frasi || A.orariP)) { A.frasi = false; A.orariP = false; aggiorna(); return true; }
    if (A.aperta && A.pdfMix) { A.pdfMix = false; aggiorna(); return true; }
    if (A.aperta && A.gate) { A.gate = null; aggiorna(); return true; }
    if (A.aperta && A.stileEd) { A.stileEd = false; A.stileTmp = null; aggiorna(); return true; }
    if (A.aperta && A.vediDoc != null) { A.vediDoc = null; A.modDoc = false; aggiorna(); return true; }
    if (A.nuovoCorso) { A.nuovoCorso = false; aggiorna(); return true; }
    if (A.impost) { A.impost = false; aggiorna(); return true; }
    if (A.aperta) {
      if (A.modulo) { salvaLista(); A.modulo = null; A.errore = ""; aggiorna(); window.scrollTo(0, 0); return true; }
      if (A.ptab && A.ptab !== "chat") { A.ptab = "chat"; A.dati = false; aggiorna(); return true; }
      if (A.homeFig) A.fig = A.homeFig; A.aperta = null; A.modulo = null; A.errore = ""; A.dati = false; aggiorna(); window.scrollTo(0, 0); return true;
    }
    if (A.rubrica && A.cliEdit) { A.cliEdit = null; aggiorna(); return true; }
    if (A.acc || A.imparare || A.rubrica || A.calcoli || A.incassi || A.agenda || !A.tutte) {
      A.acc = false; A.imparare = false; A.rubrica = false; A.calcoli = false; A.incassi = false; A.agenda = false; A.cliEdit = null; A.tutte = true; put("ass_tutte", true); A.errore = ""; aggiorna(); window.scrollTo(0, 0); return true;
    }
    return false;
  };
  if ("speechSynthesis" in window) { speechSynthesis.getVoices(); speechSynthesis.onvoiceschanged = () => speechSynthesis.getVoices(); }
  // il telefono permette l'audio solo dopo un tocco: sblocca al primo tocco
  document.addEventListener("click", () => { try { V.ctx = V.ctx || new (window.AudioContext || window.webkitAudioContext)(); if (V.ctx.state === "suspended") V.ctx.resume(); } catch (e) {} }, { capture: true });
  function pannelloVoce() {
    const imp = VI(), tv = "speechSynthesis" in window ? speechSynthesis.getVoices().filter((v) => /^it/i.test(v.lang)) : [], skip = get("ass_tts_skip", 0) > Date.now();
    return `<details class="ass-vimp"><summary>⚙️ Voce: ${imp.motore === "auto" ? (skip ? "telefono (quota Gemini finita per oggi)" : "Gemini naturale, poi telefono") : "solo telefono"}</summary>
      <label class="ass-campo"><small>Motore</small><select data-vimp="motore"><option value="auto"${imp.motore === "auto" ? " selected" : ""}>Voce Gemini naturale finché c'è quota, poi voce del telefono</option><option value="tel"${imp.motore === "tel" ? " selected" : ""}>Solo voce del telefono (illimitata)</option></select></label>
      <label class="ass-check"><label><input type="checkbox" data-vimp="diverse"${imp.diverse ? " checked" : ""}> Una voce diversa per ogni professionista</label></label>
      <label class="ass-campo"><small>Voce Gemini (se non diverse per professionista)</small><select data-vimp="gvoce">${GVOCI.map(([k, l]) => `<option value="${k}"${k === imp.gvoce ? " selected" : ""}>${l}</option>`).join("")}</select></label>
      <label class="ass-campo"><small>Voce del telefono</small><select data-vimp="tvoce"><option value="">Automatica (la migliore installata)</option>${tv.map((v) => `<option${v.name === imp.tvoce ? " selected" : ""}>${esc(v.name)}</option>`).join("")}</select></label>
      <label class="ass-campo"><small>Velocità: ${imp.vel.toFixed(2).replace(".", ",")}×</small><input type="range" min="0.8" max="1.3" step="0.05" value="${imp.vel}" data-vimp="vel"></label>
      <button class="mini" data-ass-provavoce>▶️ Prova la voce</button>
      <small class="ass-nota">Gemini legge in modo molto naturale ma il piano gratuito ne concede poche al giorno (circa 15): finita la quota l'app passa da sola alla voce del telefono fino al giorno dopo. Per migliorare la voce del telefono: Impostazioni → Gestione generale → Sintesi vocale → motore Google, voce italiana scaricata.</small></details>`;
  }
  // ---------- barra messaggi stile WhatsApp: scrivi o detta, rileggi, poi invia tu ----------
  const ICO = { mic: '<svg viewBox="0 0 24 24" class="wa-ic"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21"/></svg>', invia: '<svg viewBox="0 0 24 24" class="wa-ic"><path d="M4 12l16-8-6 16-2.5-6.5z"/></svg>', stop: '<svg viewBox="0 0 24 24" class="wa-ic"><rect x="7" y="7" width="10" height="10" rx="2"/></svg>' };
  // porta in vista l'ultimo messaggio, sopra la barra di scrittura
  function vaiUltimo() { setTimeout(() => { if (lettoreAttivo()) return; if (!A.seguo) { A.nuovi = (A.nuovi || 0) + 1; pillNuovi(); return; } const L = document.querySelectorAll("#studio-box .ass-a, #studio-box .ass-u, #studio-box .ass-scrive"), x = L[L.length - 1]; if (x) x.scrollIntoView({ block: "end", behavior: "smooth" }); }, 80); }
  // 🎧 conversazione continua (tipo Gemini Live): finita la risposta, il microfono si riapre da solo
  const SR_OK = () => !!(window.SpeechRecognition || window.webkitSpeechRecognition);
  function pillLibere() {
    if (!SR_OK()) return "";
    return `<div class="ass-libere"><button class="chip${V.libere ? " on" : ""}" data-ass-libere>🎧 Conversazione continua${V.libere ? (V.libPausa ? ": in pausa, tocca 🎤 per riprendere" : ": sì") : ""}</button></div>`;
  }
  setInterval(() => {
    if (!V.libere || V.libPausa || V.rec || !A.aperta || A.attesa || L || V.coda.length || V.occupato || document.hidden || document.body.dataset.tab !== "studio") return;
    if (V.fronte[A.aperta] != null || (A.ptab && A.ptab !== "chat") || A.modulo || A.vediDoc != null) return;
    const p = pratica(A.aperta); if (!p || p.giro) return; // i colleghi stanno ancora entrando
    if (!$("#ass-in")) return;
    detta("ass-in", null, true);
  }, 900);
  function barraMsg(id, testo, ph) {
    const reg = V.rec && V.recCampo === id, modo = reg ? "stop" : String(testo || "").trim() ? "invia" : "mic";
    return `<div class="wa-bar${reg ? " wa-reg" : ""}"><textarea id="${id}" rows="1" placeholder="${esc(ph)}">${esc(testo || "")}</textarea><button class="wa-btn wa-${modo}" data-ass-wa="${id}" aria-label="${modo === "mic" ? "Parla" : modo === "stop" ? "Ho finito di parlare" : "Invia"}" >${ICO[modo]}</button></div>${A.whisperStato ? `<small class="wa-hint wa-whisper">${esc(A.whisperStato)}</small>` : ""}${reg ? `<small class="wa-hint">🔴 Ti sto ascoltando… tocca ⏹ quando hai finito: il testo resta qui da rileggere prima di inviarlo.</small>` : ""}`;
  }
  function aggiornaBarra(el) {
    if (!el || !el.id) return; const b = document.querySelector(`[data-ass-wa="${el.id}"]`); if (!b || (V.rec && V.recCampo === el.id)) return;
    const modo = el.value.trim() ? "invia" : "mic"; b.className = "wa-btn wa-" + modo; b.innerHTML = ICO[modo]; b.setAttribute("aria-label", modo === "mic" ? "Parla" : "Invia");
    el.style.height = "auto"; el.style.height = Math.min(el.scrollHeight, 160) + "px";
  }
  // dettatura "premi per parlare": tocchi Parla, parli quanto vuoi, tocchi "Ho finito" e parte. Nessun riavvio automatico del microfono.
  function detta(idCampo, poi, auto) {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { A.errore = "La dettatura non è disponibile qui: usa il microfono della tastiera."; aggiorna(); return; }
    if (V.rec) { try { V.rec.stop(); } catch (e) {} return; }
    if (L) { zitto(); lettoreInAlto(); } // v206: parli tu → l'audio si ferma e la striscia in alto sparisce
    if (!auto && window.Whisper && (Whisper.motore() === "whisper" || (Whisper.motore() === "cloudflare" && Whisper.cloudflare())) && Whisper.disponibile()) return dettaWhisper(idCampo);
    const r = new SR(), el = $("#" + idCampo), base = el ? el.value.trim() : ""; let fin = "";
    r.lang = "it-IT"; r.interimResults = true; r.continuous = true; V.invia = false; V.auto = !!auto; V.sentito = false; V.dettato = "";
    // mani libere: se non dici niente per 12 secondi mi fermo; dopo che hai parlato, una pausa di 2 secondi = invia
    if (auto) { clearTimeout(V.silT); V.silT = setTimeout(() => { if (V.rec === r && !V.sentito) { V.libPausa = true; try { r.stop(); } catch (e) {} } }, 12000); }
    r.onresult = (ev) => { if (auto) { V.sentito = true; clearTimeout(V.silT); V.silT = setTimeout(() => { if (V.rec === r) try { r.stop(); } catch (e) {} }, 2000); } let tmp = ""; fin = ""; for (let k = 0; k < ev.results.length; k++) { const x = ev.results[k]; if (x.isFinal) fin += x[0].transcript + " "; else tmp += x[0].transcript; } V.dettato = correggiDettatura((base ? base + " " : "") + fin + tmp).replace(/\s+/g, " ").trimStart(); if (idCampo === "ass-in") A.bozza = V.dettato; const e2 = $("#" + idCampo); if (e2) e2.value = V.dettato; if (idCampo === "ass-in") A.bozza = V.dettato; };
    r.onerror = (ev) => { if (V.auto && ev.error !== "no-speech") V.libPausa = true; if (ev.error === "not-allowed" || ev.error === "service-not-allowed") A.errore = "Consenti all'app l'uso del microfono per dettare."; };
    r.onend = () => {
      V.rec = null; const e2 = $("#" + idCampo); if (e2) e2.value = correggiDettatura(e2.value || V.dettato || ""); const txt = e2 ? e2.value.trim() : String(V.dettato || "").trim(); V.dettato = "";
      clearTimeout(V.silT);
      if (V.auto && idCampo === "ass-in" && A.aperta) { V.auto = false; // conversazione continua: parte da solo
        if (txt && /^\s*(basta|stop|fine conversazione|smetti di ascoltare)\b/i.test(txt)) { V.libere = false; put("ass_mani_libere", false); A.bozza = ""; aggiorna(); return; }
        if (txt) { if (e2) e2.value = ""; A.bozza = ""; if (/\b(fine|chiudi(amo)?|termina) (la )?riunione\b|\babbiamo finito\b/i.test(txt)) chiudiRiunione(); else invia(txt); return; }
        V.libPausa = true; aggiorna(); return; }
      V.auto = false;
      if (idCampo === "ass-in") A.bozza = txt; else if (/^ass-t-/.test(idCampo)) salvaCampo(idCampo, txt); else A.accTesto = txt;
      aggiorna(); // il testo resta nel riquadro: lo rileggi, lo correggi e tocchi Invia (oppure parli ancora)
      const e3 = $("#" + idCampo); if (e3) { aggiornaBarra(e3); }
    };
    V.rec = r; V.recCampo = idCampo; r.start();
    aggiorna();
  }
  // 🎙️ stessa dettatura, ma trascritta da Whisper sul telefono (anche senza rete)
  function dettaWhisper(idCampo) {
    const el = $("#" + idCampo), base = el ? el.value.trim() : "";
    const fine = (txt) => {
      V.rec = null; A.whisperStato = ""; const e2 = $("#" + idCampo), v = correggiDettatura(((base ? base + " " : "") + (txt || "")).replace(/\s+/g, " ").trim());
      if (e2) e2.value = v;
      if (idCampo === "ass-in") A.bozza = v; else if (/^ass-t-/.test(idCampo)) salvaCampo(idCampo, v); else A.accTesto = v;
      aggiorna(); const e3 = $("#" + idCampo); if (e3) aggiornaBarra(e3);
    };
    V.rec = { stop: () => { V.rec = { stop: () => {} }; V.recCampo = ""; A.whisperStato = "⏳ Trascrivo sul telefono…"; aggiorna();
      Whisper.ferma((st) => { A.whisperStato = "⏳ " + st; const h = document.querySelector(".wa-whisper"); if (h) h.textContent = A.whisperStato; })
        .then(fine).catch((e) => { A.errore = "Whisper: " + (e && e.message ? e.message : e) + ". Puoi tornare alla dettatura del telefono dal Dizionario dettatura."; fine(""); }); } };
    V.recCampo = idCampo;
    Whisper.avvia().then(() => aggiorna()).catch((e) => { V.rec = null; V.recCampo = ""; A.errore = /denied|allowed/i.test(String(e)) ? "Consenti all'app l'uso del microfono per dettare." : "Microfono non disponibile: " + e; aggiorna(); });
    aggiorna();
  }
  // ---------- il verbalizzante: dati del cliente presi dalla voce, SUL TELEFONO (all'IA vanno solo segnaposto) ----------
  const MESI = { gennaio: 1, febbraio: 2, marzo: 3, aprile: 4, maggio: 5, giugno: 6, luglio: 7, agosto: 8, settembre: 9, ottobre: 10, novembre: 11, dicembre: 12 };
  const RE_CF = /\b[A-Z]{6}\d{2}[A-EHLMPRST]\d{2}[A-Z]\d{3}[A-Z]\b/;
  function estraiDati(testo) {
    const t = " " + String(testo || "").replace(/\s+/g, " ") + " ", d = {}, c = {}, im = {};
    const nm = /(?:[Nn]uov[oa] [Cc]lient[ea]|[Cc]lient[ea]|[Ss]i chiama|[Mm]i chiamo|(?:[Ii]o )?[Ss]ono(?: di nuovo| ancora)?|[Ii]l signor[ea]?|[Ll]a signora|[Nn]ome e cognome)\s*(?:è|e)?\s*:?\s*([A-ZÀ-Ý][a-zà-ÿ']+(?:\s+(?:de|di|del|della|la|lo|d')?\s*[A-ZÀ-Ý][a-zà-ÿ']+){1,3})/.exec(t);
    if (nm) { const NO = /^(devo|deve|dobbiamo|vorrei|volevo|vuole|ho|abbiamo|avrei|per|e|ed|sono|mi|ci|la|il|lo|le|buongiorno|buonasera|salve|grazie|allora|quindi|perché|perche|siamo|abito|vivo|chiedo|serve|bisogna|vengo|sto|stiamo)$/i; const w = nm[1].trim().split(/\s+/); while (w.length > 1 && NO.test(w[w.length - 1])) w.pop(); if (w.length >= 2) c.nome = w.join(" "); }
    // dettato a voce spesso arriva tutto minuscolo («mi chiamo giuseppe esposito»): con le frasi chiare di presentazione il nome si prende lo stesso
    if (!c.nome) { const nl = /(?:mi chiamo|il mio nome (?:è|e)|nome e cognome(?:\s+(?:è|e))?\s*:?|sono (?:il signor[ea]?|la signora))\s+([a-zà-ÿ']{2,}(?:\s+[a-zà-ÿ']{1,}){1,3})/i.exec(t);
      if (nl) { const NOm = /^(devo|deve|vorrei|volevo|vuole|ho|abbiamo|avrei|per|e|ed|sono|mi|ci|vi|do|ti|il|lo|le|un|una|abito|vivo|chiedo|serve|vengo|sto|da|a|in|al|che|della|mia|mio|nato|nata|residente|codice|telefono|buongiorno|grazie)$/i, PART = /^(de|di|del|della|la|lo|d'|dello|degli)$/i;
        const w = nl[1].trim().split(/\s+/), out = [];
        for (const x of w) { if (out.length >= 2 && !PART.test(out[out.length - 1])) break; if (NOm.test(x) && !(out.length === 1 && PART.test(x))) break; out.push(x); }
        if (out.length >= 2 && !PART.test(out[out.length - 1])) c.nome = out.map((x) => x[0].toUpperCase() + x.slice(1).toLowerCase()).join(" "); } }
    if (!c.nome) delete c.nome;
    const dn = /nat[oa]\s+(?:a\s+([A-ZÀ-Ý][\wà-ÿ' ]{1,30}?)\s+)?(?:il\s+)?(\d{1,2})(?:\s+|\/|-|\.)(\d{1,2}|gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre)(?:\s+|\/|-|\.)(\d{4})/i.exec(t);
    if (dn) { const mm = isNaN(+dn[3]) ? MESI[dn[3].toLowerCase()] : +dn[3]; const data = `${String(dn[2]).padStart(2, "0")}/${String(mm).padStart(2, "0")}/${dn[4]}`; c.nascita = (dn[1] ? dn[1].trim() + ", " : "") + data; d.dataNascita = dn[0]; }
    else { const ln = /nat[oa]\s+a\s+([A-ZÀ-Ý][a-zà-ÿ']+(?:\s+[A-ZÀ-Ý][a-zà-ÿ']+)?)/.exec(t); if (ln) c.nascita = ln[1]; }
    const cfz = /codice fiscale\s*(?:è|e)?\s*:?\s*([A-Za-z0-9 ]{16,40})/i.exec(t), cfc = (cfz ? cfz[1] : "").replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 16);
    const cf = RE_CF.test(cfc) ? cfc : (RE_CF.exec(t.toUpperCase()) || [])[0]; if (cf) c.cf = cf;
    const tel = /(?:telefono|cellulare|numero di telefono|cell)\D{0,12}((?:\+?39\s?)?3\d{2}[\s.]?\d{3}[\s.]?\d{3,4})/i.exec(t); if (tel) c.tel = tel[1].replace(/[\s.]/g, "");
    const em = /([\w.+-]+)\s*(?:@|chiocciola)\s*([\w-]+)\s*(?:\.|punto)\s*([a-z]{2,6})/i.exec(t); if (em) c.email = `${em[1]}@${em[2]}.${em[3]}`.toLowerCase();
    const via = /\b(via|viale|vico|vicolo|piazza|corso|largo|località|contrada|traversa|strada)\s+([A-ZÀ-Ýa-zà-ÿ'.]+(?:\s+[A-ZÀ-Ýa-zà-ÿ'.]+){0,4}?)(?:\s*,?\s*(?:numero|n\.?|civico)?\s*(\d+[a-zA-Z]?))?(?=\s*[,.;]|\s+(?:a|in|nel|al|comune|foglio|particella|che|dove|piano|scala|interno|int|rendita|categoria|classe)\b|\s*$)/i.exec(t);
    if (via) im.indirizzo = `${via[1][0].toUpperCase() + via[1].slice(1).toLowerCase()} ${via[2]}${via[3] ? " " + via[3] : ""}`.trim();
    if (via) { const dopo = /^\s*,?\s*(?:a|in)\s+([A-ZÀ-Ý][a-zà-ÿ']+(?:\s+(?:di|de|del)?\s*[A-ZÀ-Ý][a-zà-ÿ']+)?)/.exec(t.slice(via.index + via[0].length)); if (dopo) im.comune = dopo[1].trim(); }
    const com = /(?:[Cc]omune di|nel comune di|situat[oa] a|si trova a|immobile a|casa a|terreno a)\s+([A-ZÀ-Ý][a-zà-ÿ']+(?:\s+(?:di|de|del|a|al)?\s*[A-ZÀ-Ý][a-zà-ÿ']+){0,3})/.exec(t); if (com && !im.comune) im.comune = com[1].trim();
    const fo = /foglio\s*(?:n\.?|numero)?\s*(\d+)/i.exec(t), pa = /(?:particella|mappale)\s*(?:n\.?|numero)?\s*(\d+)/i.exec(t), su = /\bsub(?:alterno)?\s*(?:n\.?|numero)?\s*(\d+)/i.exec(t), ca = /categoria\s*(?:catastale)?\s*([A-F])\s*\/?\s*(\d{1,2})/i.exec(t);
    const rd = /rendita\s*(?:catastale)?\s*:?\s*(?:euro|eur|€)?\s*:?\s*(\d{1,3}(?:\.\d{3})*,\d{2}|\d+(?:,\d{1,2})?)/i.exec(t); if (rd) im.rendita = rd[1];
    if (fo) im.foglio = fo[1]; if (pa) im.particella = pa[1]; if (su) im.sub = su[1]; if (ca) im.categoria = ca[1].toUpperCase() + "/" + ca[2];
    return { c, im, d };
  }
  window.estraiDatiCliente = estraiDati;
  // ogni dato riconosciuto va nella rubrica e nella pratica (solo i campi vuoti) e resta sul telefono
  function annota(pid, testo) {
    const p = pratica(pid); if (!p) return [];
    const { c, im } = estraiDati(testo), fatti = [];
    if (Object.keys(c).length) {
      let cl = cliente(p.cliente);
      if (!cl && (c.nome || c.cf)) { cl = trovaCliente(c); if (cl) { p.cliente = cl.id; fatti.push("cliente già in rubrica"); } else if (c.nome) { cl = { id: nuovoId(), tipo: "privato" }; CL.push(cl); p.cliente = cl.id; } }
      if (cl) Object.entries(c).forEach(([k, v]) => { if (!cl[k]) { cl[k] = v; fatti.push(({ nome: "nome", nascita: "nascita", cf: "codice fiscale", tel: "telefono", email: "email" })[k] || k); } });
      salvaClienti();
    }
    p.imm = p.imm || {};
    Object.entries(im).forEach(([k, v]) => { if (!p.imm[k]) { p.imm[k] = v; fatti.push(({ indirizzo: "indirizzo", comune: "Comune", foglio: "foglio", particella: "particella", sub: "subalterno", categoria: "categoria" })[k] || k); } });
    if (fatti.length) { salvaLista(); const M = msgsDi(pid); M.push({ r: "v", t: fatti, d: Date.now() }); put("ass_p_" + pid, M); }
    return fatti;
  }
  // prima di inviare all'IA: nomi, codici fiscali, nascita, telefoni ed email diventano segnaposto
  function maschera(testo, pid) {
    let t = String(testo || "");
    const p = pratica(pid) || {}, cl = cliente(p.cliente) || {};
    const sost = (val, seg) => { if (val && String(val).length > 2) t = t.split(String(val)).join(seg); };
    sost(cl.cf, "{{CLIENTE.CF}}"); sost(cl.nome, "{{CLIENTE.NOME}}"); sost(cl.tel, "[telefono]"); sost(cl.email, "[email]");
    // altri dati personali: campi "personali" dei modelli compilati (firmatari, testimoni, PEC…) e nomi degli altri clienti in rubrica
    Object.entries(p.moduli || {}).forEach(([mid, d]) => { const m = MOD()[mid]; if (!m || !m.sez || !d) return; m.sez.forEach((s2) => s2.f.forEach((f) => { if (f && f.p && d[f.k] && typeof d[f.k] === "string") sost(d[f.k].trim(), "[dato personale]"); })); });
    CL.forEach((c) => { if (c.id !== cl.id && c.nome && /\s/.test(c.nome.trim())) sost(c.nome.trim(), "[altro cliente]"); });
    if (cl.nome) cl.nome.split(/\s+/).filter((w) => w.length > 3).forEach((w) => { t = t.replace(new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "g"), "[nome]"); });
    const { d } = estraiDati(t); if (d.dataNascita) t = t.split(d.dataNascita).join("nato/a il [data di nascita]");
    t = t.replace(new RegExp(RE_CF.source, "g"), "[codice fiscale]").replace(/\b[A-Z]{3}\s?[A-Z]{3}\s?\d{2}\s?[A-Z]\s?\d{2}\s?[A-Z]\s?\d{3}\s?[A-Z]\b/g, "[codice fiscale]");
    t = t.replace(/\bIT\s?\d{2}\s?[A-Z]\s?(?:\d\s?){10}(?:[0-9A-Z]\s?){12}\b/g, "[IBAN]").replace(/[\w.+-]+@[\w-]+\.[a-z]{2,6}/gi, "[email]").replace(/(?:\+?39\s?)?3\d{2}[\s.]?\d{3}[\s.]?\d{3,4}/g, "[telefono]");
    return t;
  }
  // ---------- nuove competenze da imparare (app, software, portali, procedure) ----------
  const RE_NUOVO = /\b(nuov[aoie]|lanciat[aoie]|disponibile|al via|arriva|debutta|online)\s.{0,50}?(app|applicazione|software|piattaforma|portale|servizio (?:online|telematico)|procedura telematica|modulistica|funzionalità|versione)(?![a-z])|\b(app|software|piattaforma|portale)\s.{0,30}?(nuov[aoie]|aggiornat[aoie])(?![a-z])/i;
  const IMPARATE = ["f73d788d939dd61a", "a09b29089c2e39d2", "47c4f87a8c24cd6d", "5e6a29cfb059391c", "c06fd3d3cf8b0803", "ccbeb7e4c7adbff9", "2749beaffe2517fb", "65f910a5d6e371f5", "1bd15b038e48bba7", "a1913dfcac4daa8f", "26a4a917d1a1dda2"];
  // temi già imparati: le stesse notizie riprese da altri giornali non tornano in "Da imparare"
  const TEMI_IMPARATI = [/accordo stato.?regioni\s*2025|formator[ei].{0,80}(sicurezza|accordo|2025)|corso datore di lavoro/i, /eduscopio|scuole migliori d.italia|(classifica|migliori).{0,40}(scuole superiori|licei).{0,40}(fondazione agnelli|2026)/i, /\bqgis\b|georeferenzia.{0,60}vincol|vincol.{0,60}(portal[ei] cartografic|georeferenzia)/i, /accordo stato.?regioni.{0,80}(formazion|cors)|(cors[oi]|formazion).{0,80}(datore di lavoro|preposto|rspp|rls).{0,80}(accordo|2025|linee guida)/i, /imu precompilat/i, /delega.{0,40}gse|gse.{0,40}delega/i, /fiume sarno.{0,60}(app|segnal)|(app|segnal).{0,60}fiume sarno|occhi sul sarno/i, /piattaforma.{0,60}(alloggi|case|casa)|(alloggi|case|casa).{0,40}(accessibil|prezzi accessibili)/i, /edilizia in un clic|edilizia scolastica.{0,60}(piattaforma|portale)|(piattaforma|portale).{0,60}edilizia scolastica/i, /cosmo v9|jsign3|dispositiv\w* (di )?firma qualificata|\bqscd\b/i, /(apertura|aprire) .{0,20}partita iva.{0,60}(online|telematic|agenzia)|partita iva.{0,40}(servizio online|procedura telematica)/i, /(affitt|locazion)\w* (brevi|turistic).{0,80}(modul|modell)|(modul|modell).{0,60}(affitt|locazion)\w* (brevi|turistic)/i]; // notizie già trasformate in competenze dell'app
  // v387: il calcolo passa su migliaia di notizie con espressioni lunghe: si rifà solo se cambiano le notizie, le ignorate o l'ora (prima a ogni disegno dello Studio = blocchi da 300 ms)
  let _CDN = { k: "", v: [] };
  function competenzeDaNotizie() {
    const nw = (typeof state !== "undefined" && state.news) || [], ig = get("ass_imp_ign", []), k = nw.length + "|" + (nw[0] || {}).id + "|" + (nw[nw.length - 1] || {}).id + "|" + ig.length + "|" + Math.floor(Date.now() / 36e5);
    if (_CDN.k === k) return _CDN.v; const v = competenzeDaNotizie0(); _CDN = { k, v }; return v;
  }
  function competenzeDaNotizie0() {
    const ign = [...get("ass_imp_ign", []), ...IMPARATE], limite = Date.now() - 21 * 864e5, out = [];
    ((typeof state !== "undefined" && state.news) || []).forEach((n) => {
      if (ign.includes(n.id) || TEMI_IMPARATI.some((re) => re.test(n.titolo || "")) || !RE_NUOVO.test(n.titolo || "") || new Date(n.pubblicata || n.data || 0).getTime() < limite || /vulnerabil|pubblicit|regole|risarciment/i.test(n.titolo || "")) return;
      const f = FIGURE.find((x) => (n.prof || []).some((q) => x.prof.includes(q))) || FIGURE.find((x) => (x.chips || []).some((c) => (n.titolo || "").toLowerCase().includes(c.toLowerCase().split(" ")[0])));
      if (f && (!n.nicchia || n.nicchia === "edilizia")) out.push({ id: n.id, fig: f.id, t: n.titolo, link: n.link, da: "notizie" });
    });
    return out.slice(0, 40);
  }
  // una competenza già imparata non torna in "Da imparare", anche se l'aveva segnalata un assistente in chat
  const giaImparata = (x) => TEMI_IMPARATI.some((re) => re.test(x.t || "") || re.test(x.m || ""));
  const competenze = () => [...get("ass_imparare", []).filter((x) => !x.fatto && !giaImparata(x)), ...competenzeDaNotizie()];
  const richiestaClaude = (x) => { const f = FIGURE.find((y) => y.id === x.fig) || {}; return `Claude, nell'app Rassegna (repo super-agente) aggiungi questa NUOVA COMPETENZA per ${f.nome || "lo studio"}: "${x.t}"${x.link ? ` (fonte: ${x.link})` : ""}${x.m ? ` — ${x.m}` : ""}. Studiala con le skill replica (ricerca, confronto, costruzione, test) e aggiungi nell'app quello che serve: modello guidato con "Come si fa", strumento o calcolatore, istruzioni per l'assistente. Gratis, senza servizi a pagamento.`; };
  // 📚 APPRENDIMENTO AUTOMATICO: le cose "da imparare" le studiano da soli (con verifica sul web), senza che l'utente faccia nulla
  const appreseDi = (fid) => get("ass_apprese", []).filter((x) => x.fig === fid).slice(-15);
  // v368: tutto automatico. Ogni giro studia fino a 6 argomenti; quelli che il web non conferma dopo 2 tentativi vanno in ARCHIVIO con il motivo (mai persi: «Rimetti»).
  const archImp = () => get("ass_imp_arch", []);
  function archiviaImp(x, motivo) { const A2 = archImp(); if (!A2.some((y) => (y.id && y.id === x.id) || y.t === x.t)) A2.push({ id: x.id || "", fig: x.fig, t: x.t, m: x.m || "", link: x.link || "", da: x.da || "chat", motivo: String(motivo || "").slice(0, 160), d: Date.now() }); put("ass_imp_arch", A2.slice(-200)); }
  function rimettiImp(i) { const A2 = archImp(), x = A2[i]; if (!x) return false; A2.splice(i, 1); put("ass_imp_arch", A2);
    if (x.da === "notizie") put("ass_imp_ign", get("ass_imp_ign", []).filter((k) => k !== x.id)); else { const Ls = get("ass_imparare", []), y = Ls.find((z) => (x.id && z.id === x.id) || z.t === x.t); if (y) y.fatto = false; else Ls.push({ id: x.id || nuovoId(), fig: x.fig, t: x.t, m: x.m, da: "studio", link: x.link }); put("ass_imparare", Ls); }
    const T = get("ass_imp_tent", {}); delete T[x.id || x.t]; put("ass_imp_tent", T); return true; }
  window.ImparareArchivio = { lista: archImp, rimetti: rimettiImp };
  async function autoApprendimento(forza, silenzio) {
    const st = get("ass_appr_stato", {}), ora = Date.now(), res = { imparate: [], archiviate: 0, restano: 0, errore: "" };
    if ((!forza && st.quando && ora - st.quando < 30 * 60000) || A.apprendendo || !haIA()) { res.errore = !haIA() ? "nessuna IA collegata" : ""; return res; }
    const L = competenze().slice(0, 6); put("ass_appr_stato", { quando: ora }); if (!L.length) return res;
    A.apprendendo = true; if (!silenzio) aggiorna();
    try {
      const r = await rispondi(L.map((x, i) => `[K${i + 1}] per ${nomeFig(x.fig)} (id ${x.fig}): ${x.t}${x.m ? " – " + x.m : ""}${x.link ? " (" + x.link + ")" : ""}`).join("\n"), { senzaStoria: true, web: true, sistema: `Sei il responsabile della formazione di uno studio tecnico multidisciplinare in provincia di Caserta. Per ogni argomento cerca sul web le fonti ufficiali e aggiornate e prepara la scheda di studio del professionista indicato: cos'è, a cosa serve nel lavoro di tutti i giorni, come si usa passo per passo (portali, software o procedure gratuite), norme e date in vigore, errori da evitare. Scarta ciò che è vecchio, superato o pubblicitario. Rispondi SOLO con righe: Knumero | id_professionista | nome breve | scheda in 2-4 frasi precise con norme e date. Per gli argomenti da scartare: Knumero | SCARTA | motivo.` });
const ap = get("ass_apprese", []), ign = get("ass_imp_ign", []), Ls = get("ass_imparare", []), T = get("ass_imp_tent", {}), visti = new Set();
      String(r.testo || "").split("\n").forEach((riga) => { const m = /^\s*[-*•]?\s*K(\d+)\s*\|\s*([a-z_A-Z]+)\s*\|\s*([^|]+?)\s*(?:\|\s*(.+))?$/.exec(riga); if (!m) return; const x = L[+m[1] - 1]; if (!x) return; visti.add(+m[1] - 1);
        if (x.da === "notizie") ign.push(x.id); else { const y = Ls.find((z) => z.id === x.id || z.t === x.t); if (y) y.fatto = true; }
        if (m[2] === "SCARTA") { archiviaImp(x, "scartata: " + m[3].replace(/\*\*/g, "")); res.archiviate++; return; }
        if (m[4]) { const o = { fig: FIGURE.some((f) => f.id === m[2]) ? m[2] : x.fig, nome: m[3].replace(/\*\*/g, "").slice(0, 80), t: m[4].replace(/\*\*/g, "").slice(0, 600), link: x.link || "", fonti: (r.web || []).slice(0, 3).map((w) => w.uri), d: Date.now() }; if (!ap.some((y) => y.fig === o.fig && y.nome === o.nome)) ap.push(o); res.imparate.push(o.nome);
          if (x.da === "studio" && window.Approvazioni) window.Approvazioni.proponi({ da: nomeFig(o.fig), titolo: "Strumento nuovo: " + o.nome, dettaglio: (x.m || o.t).slice(0, 300), tipo: "strumento", dati: { nome: o.nome, link: x.link || "" } }); } });
      L.forEach((x, i) => { if (visti.has(i)) return; const k = x.id || x.t; T[k] = (T[k] || 0) + 1; if (T[k] >= 2) { if (x.da === "notizie") ign.push(x.id); else { const y = Ls.find((z) => z.id === x.id || z.t === x.t); if (y) y.fatto = true; } archiviaImp(x, "il web non l'ha confermato dopo 2 tentativi"); res.archiviate++; delete T[k]; } });
      put("ass_apprese", ap.slice(-300)); put("ass_imp_ign", ign.slice(-500)); put("ass_imparare", Ls); put("ass_imp_tent", T);
    } catch (e) { res.errore = String((e && e.message) || e).slice(0, 120); problema("Apprendimento automatico delle competenze", e); } finally { A.apprendendo = false; res.restano = competenze().length; if (!silenzio) aggiorna(); }
    return res;
  }
  // v368: «Studia ora» (facoltativo) e giro automatico: studia le novità, poi tutto ciò che è «da imparare», finché non resta niente. Riepilogo breve in ass_riep.
  async function studiaTutto(manuale) {
    if (A.studiaTutto || !haIA()) { if (manuale && !haIA()) { A.stMsg = "Serve almeno un'IA collegata (Impostazioni → IA)."; aggiorna(); } return; }
    A.studiaTutto = true; const riep = { quando: Date.now(), imparate: [], archiviate: 0, manuale: !!manuale }; A.stMsg = "Studio le novità…"; aggiorna();
    try {
      await studioQuotidiano(!!manuale);
      for (let giro = 0; giro < 6 && competenze().length; giro++) {
        A.stMsg = `Imparo… restano ${competenze().length} argomenti`; aggiorna();
        const r = await autoApprendimento(true, true); riep.imparate.push(...r.imparate); riep.archiviate += r.archiviate;
        if (r.errore) { riep.errore = r.errore; break; }
      }
    } catch (e) { riep.errore = String((e && e.message) || e).slice(0, 120); }
    A.studiaTutto = false; riep.restano = competenze().length;
    A.stMsg = riep.errore ? `Non sono riuscito a finire: ${riep.errore}. Riprovo da solo più tardi.` : `Fatto: ${riep.imparate.length} cose imparate${riep.archiviate ? `, ${riep.archiviate} archiviate (le ritrovi in fondo)` : ""}${riep.restano ? `, ne restano ${riep.restano}` : ""}.`;
    put("ass_riep", riep); if (window.Popup && manuale) window.Popup.toast(A.stMsg); aggiorna();
  }
  setTimeout(() => { if (!window.Leggera()) studiaTutto(false); }, 40000); setInterval(() => { if (!document.hidden && !window.Leggera()) studiaTutto(false); }, 30 * 60000); // automatico: nessun tasto da premere
  window._autoApprendimento = autoApprendimento;
  function renderImparare() {
    const L = competenze();
    return `<div class="ass-studio"><div class="ass-st-top"><b>🆕 Da imparare</b><button class="mini" data-ass-acc>← Accoglienza</button></div>
      ${pannelloStudio()}
      <p class="ass-nota"><b>Come funziona.</b> Fa tutto da solo: ogni mezz'ora (e di notte con l'ufficio H24) gli assistenti leggono le novità, le verificano sul web, imparano e le usano nelle pratiche. Tu devi solo leggere qui sotto cosa hanno imparato; gli strumenti nuovi arrivano in «Da approvare» e ciò che scartano resta in archivio.</p>
      ${A.stMsg ? `<p class="ass-nota">${A.studiaTutto ? "⏳ " : "✓ "}${esc(A.stMsg)}</p>` : ""}
      ${(() => { const R = get("ass_riep", null); return R ? `<p class="ass-nota"><small>Ultimo giro: ${new Date(R.quando).toLocaleString("it-IT", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })} · imparate ${R.imparate.length}${R.archiviate ? " · archiviate " + R.archiviate : ""}${R.restano ? " · in coda " + R.restano : ""}</small></p>` : ""; })()}
      ${(() => { const Ap = get("ass_apprese", []).slice(-30).reverse(); return Ap.length ? `<div class="ass-area"><div class="ass-area-t"><span>📚 Cosa hanno imparato</span><small>${Ap.length} recenti</small></div>${Ap.map((c) => { const f = FIGURE.find((y) => y.id === c.fig) || {}; return `<p style="margin:4px 0"><b>${f.ic || ""} ${esc(f.nome || "")} · ${esc(c.nome)}</b> <small>${new Date(c.d).toLocaleDateString("it-IT")}</small><br><small>${esc(c.t)}</small>${(c.fonti && c.fonti[0]) || c.link ? `<br><small><a href="${esc((c.fonti && c.fonti[0]) || c.link)}" target="_blank" rel="noopener">fonte</a></small>` : ""}</p>`; }).join("")}</div>` : ""; })()}
      ${A.apprendendo ? `<p class="ass-nota">⏳ Stanno studiando…</p>` : ""}
      ${L.length ? L.map((x, i) => { const f = FIGURE.find((y) => y.id === x.fig) || {}; return `<div class="ass-area"><div class="ass-area-t"><span>${f.ic || "🆕"} ${esc(f.nome || "")}</span><small>${x.da === "notizie" ? "dalle notizie" : "segnalata in chat"}</small></div><p style="margin:4px 0 8px;line-height:1.4"><b>${esc(x.t)}</b>${x.m ? `<br><small>${esc(x.m)}</small>` : ""}</p>${x.link ? `<a class="lk" href="${esc(x.link)}" target="_blank" rel="noopener">Apri la fonte</a>` : ""}<details class="ass-nota"><summary>Facoltativo</summary><div class="ass-form-b" style="flex-direction:row;margin-top:8px"><button class="pop-btn" data-ass-impcopia="${i}">📋 Prepara la richiesta</button><button class="pop-btn sec" data-ass-impign="${i}">Archivia</button></div></details></div>`; }).join("") : `<p class="ass-vuoto">Niente in coda: hanno già studiato tutto.</p>`}
      ${(() => { const R = archImp().slice().reverse(); return R.length ? `<details class="ass-area"><summary><b>🗃️ Archivio (${R.length})</b> <small>scartate o non confermate: si possono rimettere</small></summary>${R.slice(0, 30).map((x) => `<p style="margin:6px 0"><b>${esc(x.t)}</b><br><small>${esc(x.motivo)}</small> <button class="mini" data-ass-imprimetti="${archImp().indexOf(x)}">Rimetti in coda</button></p>`).join("")}</details>` : ""; })()}</div>`;
  }
  // ---------- riunione a voce ----------
  // ---------- RICHIESTE DI INGRESSO: ogni collega chiede il permesso prima di parlare ----------
  // i colleghi entrano da soli (impostazione predefinita): parlano uno dopo l'altro come in una riunione vera
  const ingressoAuto = () => get("ass_ingresso", "auto") === "auto";
  function quandoLibero(fn, n = 0) { if (!A.attesa) return fn(); if (n < 600) setTimeout(() => quandoLibero(fn, n + 1), 400); }
  function chiediIngresso(pid, req, testo) {
    if (ingressoAuto() && req.modo === "chat" && (req.tipo === "entra" || req.tipo === "quadro")) {
      testo = req.tipo === "entra" ? testo.replace("bussa: «Posso entrare? ", "entra: «") : `🧭 ${nomeFig(req.fig)}: «Ho sentito i colleghi: faccio il quadro finale.»`;
      const M = msgsDi(pid); M.push({ r: "a", fig: req.fig, req: Object.assign({ stato: "attesa", auto: true }, req), t: testo, d: Date.now() }); put("ass_p_" + pid, M); aggiorna(); vaiUltimo();
      const i = M.length - 1; quandoLibero(() => { const p = pratica(pid); if (p && p.giro) rispondiIngresso(pid, i, "si"); });
      return;
    }
    const M = msgsDi(pid); M.push({ r: "a", fig: req.fig, req: Object.assign({ stato: "attesa" }, req), t: testo, d: Date.now() }); put("ass_p_" + pid, M); aggiorna(); vaiUltimo();
    if (vocAuto()) leggi(testo.replace(/^\S+\s/, ""), pid + ":" + (M.length - 1), req.fig);
  }
  function mostraIngresso(pid) {
    const p = pratica(pid); if (!p || !p.giro) return; const g = p.giro;
    if (g.coda.length) { const x = g.coda[0]; chiediIngresso(pid, { tipo: "entra", modo: "chat", fig: x.id, da: x.da }, `🚪 ${nomeFig(x.id)} bussa: «Posso entrare? ${x.m}»`); return; }
    if (g.entrati >= 1) chiediIngresso(pid, { tipo: "quadro", modo: "chat", fig: g.chi }, `🧭 ${nomeFig(g.chi)}: «Ho sentito i colleghi. Faccio il quadro finale con chi fa cosa?»`);
    else { delete p.giro; salvaLista(); }
  }
  async function rispondiIngresso(pid, i, scelta) {
    const p = pratica(pid), M = msgsDi(pid), m = M[i]; if (!p || !m || !m.req || m.req.stato !== "attesa" || A.attesa) return;
    m.req.stato = scelta; put("ass_p_" + pid, M); if (!m.req.auto) zitto(); aggiorna();
    const q = m.req;
    if (q.tipo === "doc") { if (scelta === "si") { salvaLista(); await invia("", { modulo: q.mid }); } return; }
    if (q.modo === "colloquio") {
      const c = p.coll; if (!c) return;
      if (q.tipo === "quadro") { if (scelta === "si") chiudiColloquio(pid); else { c.attiva = false; salvaLista(); } return; }
      const nx = c.colleghi.find((x) => x.id === q.fig);
      if (scelta === "si" && nx) { const ok = await apriColloquio(pid, nx.id, sintesiCaso(pid), nomeFig(nx.da)); if (!ok) { c.fatti.push(nx.id); prossimaDomanda(pid); } return; }
      if (!c.fatti.includes(q.fig)) c.fatti.push(q.fig);
      if (scelta === "dopo") { M.push({ r: "a", fig: q.fig, coinv: [{ id: q.fig, m: "Più avanti: " + (nx ? nx.motivo : "") }], t: `⏳ ${nomeFig(q.fig)} interverrà più avanti.`, d: Date.now() }); put("ass_p_" + pid, M); }
      salvaLista(); prossimaDomanda(pid); return;
    }
    const g = p.giro; if (!g) return;
    if (q.tipo === "quadro") {
      delete p.giro; salvaLista();
      if (scelta === "si") { A.fig = g.chi; await invia(`Hai sentito i colleghi su: "${g.domanda}". Ricomponi il QUADRO FINALE per l'utente: 1) cosa fare subito (oggi/domani) in ordine, 2) il percorso completo passo per passo con chi se ne occupa, 3) documenti da raccogliere, 4) rischi o sanzioni se si salta un passaggio, 5) MIGLIORIE: come far risparmiare il cliente, fargli guadagnare di più o fare prima${g.opp ? " (la regia ha segnalato: " + g.opp + ")" : ""}. Breve e operativo. In fondo aggiungi una riga per ogni compito da assegnare, esattamente così: COMPITO: <id del professionista> | <cosa fare> | <entro quando>`, { fig: g.chi, nascondi: true, intervento: "quadro finale", quadro: true }); }
      return;
    }
    const x = g.coda.shift(); salvaLista();
    if (scelta === "si" && x) {
      A.fig = x.id;
      await invia(`Il collega ${nomeFig(x.da)} ti ha fatto entrare nella stanza: "${x.m}". Rispondi direttamente al collega e all'utente, dal tuo punto di vista, in modo breve e concreto (massimo 12 righe), basandoti sulla conversazione e su quanto già detto dai colleghi. Confrontati con loro come in una riunione: se un collega ha detto qualcosa di impreciso o superato correggilo citando articolo e norma vigente; se sei d'accordo aggiungi solo ciò che manca. Solo cose verificabili: niente numeri o norme inventate. Se non hai niente di rilevante da aggiungere dillo in una riga.`, { fig: x.id, nascondi: true, intervento: m.req && m.req.auto ? `entra in riunione, chiamato da: ${nomeFig(x.da)}` : `fatto entrare da: ${nomeFig(x.da)}` });
      g.entrati++;
      const Ms = msgsDi(pid), ult = Ms[Ms.length - 1];
      if (ult && ult.fig === x.id && ult.coinv) ult.coinv.forEach((y) => { if (y.id !== g.chi && !g.coda.some((z) => z.id === y.id) && g.coda.length < 3) { y.fatto = true; g.coda.push({ id: y.id, m: y.m, da: x.id }); } });
      put("ass_p_" + pid, Ms); A.fig = g.chi; salvaLista();
    } else if (scelta === "dopo" && x) { M.push({ r: "a", fig: x.id, coinv: [{ id: x.id, m: x.m }], t: `⏳ ${nomeFig(x.id)} interverrà più avanti.`, d: Date.now() }); put("ass_p_" + pid, M); }
    mostraIngresso(pid);
  }
  // ---------- COLLOQUIO GUIDATO: il professionista fa domande al cliente e compila i documenti con le risposte ----------
  const nomeFig = (id) => (FIGURE.find((x) => x.id === id) || {}).nome || "Assistente";
  function campiCandidati(fig, p) {
    const idx = {}, righe = [];
    Object.entries(MOD()).forEach(([mid, m]) => {
      if (!(m.per || []).includes(fig) || !m.sez) return;
      const d = (p.moduli || {})[mid] || {}, campi = [];
      m.sez.forEach((s2) => s2.f.forEach((f) => {
        if (!f || f.tipo === "tab" || f.tipo === "rub" || f.da) return;
        const v = d[f.k]; if (v !== undefined && v !== "" && !(Array.isArray(v) && !v.length)) return;
        idx[mid + "." + f.k] = f; campi.push(`${f.k}=${f.l}${f.o ? " [" + f.o.slice(0, 8).join("/") + "]" : ""}`);
      }));
      if (campi.length) righe.push(`${mid} (${m.nome}): ${campi.join("; ")}`);
    });
    return { txt: righe.join("\n").slice(0, 7000), idx };
  }
  const sintesiCaso = (pid) => msgsDi(pid).filter((m) => m.r === "u").map((m) => m.t).join(" / ").slice(-1500);
  function converti(f, t) {
    const x = String(t).trim();
    if (f.tipo === "n") { const m = /-?\d+(?:[.,]\d+)?/.exec(x.replace(/\.(?=\d{3}\b)/g, "")); return m ? m[0].replace(",", ".") : x; }
    if (f.tipo === "d") { const m = /(\d{1,2})(?:\s+|\/|-|\.)(\d{1,2}|gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre)(?:\s+|\/|-|\.)(\d{4})/i.exec(x); if (m) { const mm = isNaN(+m[2]) ? MESI[m[2].toLowerCase()] : +m[2]; return `${m[3]}-${String(mm).padStart(2, "0")}-${String(m[1]).padStart(2, "0")}`; } return x; }
    if (f.tipo === "s" && f.o) { const lx = x.toLowerCase(); return f.o.find((o) => lx.includes(o.toLowerCase()) || o.toLowerCase().includes(lx)) || f.o.find((o) => o.toLowerCase().split(/\W+/).filter((w) => w.length > 3).some((w) => lx.includes(w))) || x; }
    if (f.tipo === "c" && f.o) { const lx = x.toLowerCase(); const sel = f.o.filter((o) => o.toLowerCase().split(/\W+/).filter((w) => w.length > 3).some((w) => lx.includes(w))); return sel.length ? sel : [x]; }
    return x;
  }
  // risposta del colloquio scritta a parole (capita con le IA gratuite): le righe con «?» diventano le domande, il resto la risposta
  function colloquioDaTesto(t) {
    const righe = String(t || "").replace(/\*\*/g, "").split(/\n+/).map((x) => x.trim()).filter(Boolean), dom = [], ris = [];
    righe.forEach((x) => { const q = x.replace(/^(?:\d+[.)]|[-*•])\s*/, "").trim(); if (/\?\s*$/.test(q) && q.length > 6 && q.length < 240) dom.push({ mid: "", k: "", q }); else if (!dom.length) ris.push(x); });
    if (!dom.length) return null;
    return { risposta: ris.join(" ").replace(/\s+/g, " ").slice(0, 600) || "Per preparare la pratica le faccio qualche domanda.", modelli: [], domande: dom.slice(0, 8), colleghi: [] };
  }
  async function apriColloquio(pid, fig, testo, daChi, giaRisposto) {
    const p = pratica(pid); if (!p) return false;
    p.coll = p.coll || { coda: [], colleghi: [], fatti: [], modelli: [] };
    const cand = campiCandidati(fig, p), altri = FIGURE.filter((x) => x.id !== fig && !p.coll.fatti.includes(x.id)).map((x) => `${x.id}: ${x.nome}`).join("; ");
    const prompt = `${daChi ? `Il collega ${daChi} ti ha chiamato nella stanza dove sta parlando con il cliente.` : "Il cliente è appena arrivato in studio e parla con te."} Quello che il cliente ha detto finora: "${testo}".
Conduci il COLLOQUIO come in uno studio vero: ascolti, inquadri e fai domande per avere i dati che servono a compilare i documenti.${giaRisposto ? "\nHAI GIÀ RISPOSTO in modo completo alle sue domande: nella \"risposta\" non ripetere le informazioni, digli solo in una frase che per preparare la pratica ora gli fai qualche domanda." : ""}
1) "risposta": 2-4 frasi parlate rivolte al cliente (accoglilo, inquadra la pratica, digli che ora gli fai qualche domanda). Niente elenchi.
2) "modelli": gli id dei documenti da preparare, scelti SOLO tra quelli sotto.
3) "domande": al massimo 8 domande brevi e chiare, una alla volta come le faresti a voce, solo per dati che servono davvero e che non sono già noti, nell'ordine giusto. Collega ognuna al campo con "mid" e "k" presi dall'elenco; se è una domanda di inquadramento senza campo usa "mid":"" e "k":"".
4) "colleghi": solo i colleghi che devono intervenire dopo di te per completare la pratica (id e motivo breve). Lista vuota se non serve nessuno.
Documenti e campi ancora vuoti:
${cand.txt || "(nessun modello per te: fai solo domande di inquadramento)"}
Colleghi disponibili: ${altri}
Rispondi SOLO con JSON valido: {"risposta":"...","modelli":["..."],"domande":[{"mid":"...","k":"...","q":"..."}],"colleghi":[{"id":"...","motivo":"..."}]}`;
    A.attesa = true; A.inPratica = pid; A.inCorso = `${nomeFig(fig)} prepara le domande`; A.docInCorso = null; passo("Sceglie i documenti e cosa chiederti…"); aggiorna();
    let j = null, errore = "", testoR = "";
    try { const r = await rispondi(prompt, { fig, cerca: testo }); testoR = r.testo || ""; j = jsonDa(testoR); } catch (e) { errore = e.message || ""; }
    if (!j && testoR) j = colloquioDaTesto(testoR); // l'IA ha risposto a parole invece che in JSON: si usano lo stesso le sue domande
    A.attesa = false; A.inPratica = null;
    if (!j) { if (errore && /CHIAVE|quota|429|Rete/i.test(errore)) A.errore = errore; return false; }
    p.coll.attiva = true; p.coll.fatti.push(fig);
    const dom = (j.domande || []).filter((d) => d && d.q && (!d.mid || cand.idx[d.mid + "." + d.k])).slice(0, 8);
    p.coll.coda = dom.map((d) => ({ fig, mid: d.mid || "", k: d.k || "", q: String(d.q).slice(0, 240) }));
    const nuoviMod = (j.modelli || []).filter((m) => MOD()[m] && !p.coll.modelli.includes(m)); p.coll.modelli.push(...nuoviMod);
    (j.colleghi || []).forEach((c) => { if (c && FIGURE.some((f) => f.id === c.id) && !p.coll.fatti.includes(c.id) && !p.coll.colleghi.some((y) => y.id === c.id)) p.coll.colleghi.push({ id: c.id, motivo: String(c.motivo || "").slice(0, 160), da: fig }); });
    salvaLista();
    const M = msgsDi(pid);
    M.push({ r: "a", fig, t: String(j.risposta || "").trim() + (nuoviMod.length ? `\n\n📄 Documenti che preparo: ${nuoviMod.map((m) => MOD()[m].nome).join(", ")}` : ""), intervento: daChi ? `chiamato da: ${daChi}` : undefined, d: Date.now() });
    put("ass_p_" + pid, M);
    if (vocAuto()) leggi(j.risposta || "", pid + ":" + (M.length - 1), fig);
    prossimaDomanda(pid);
    return true;
  }
  // intervista guidata su un modello: domande sui campi vuoti, senza IA
  function domandaCampo(f) {
    const l = f.l.replace(/\s*\(.*?\)\s*/g, " ").trim();
    if (f.tipo === "s" && f.o) return `${l}: ${f.o.join(", ")}?`;
    if (f.tipo === "c" && f.o) return `${l}? Dimmi quali, ad esempio ${f.o.slice(0, 4).map((o) => o.toLowerCase().split(/[,(]/)[0].trim()).join(", ")}…`;
    if (f.tipo === "d") return `${l}? Dimmi la data.`;
    return `${l}?`;
  }
  function intervistaModello(pid, mid) {
    const p = pratica(pid), m = MOD()[mid]; if (!p || !m || !m.sez) return;
    const d = datiMod(p, mid), coda = [];
    m.sez.forEach((s2) => s2.f.forEach((f) => { if (!f || f.tipo === "tab" || f.tipo === "rub" || f.da || f.v) return; const v = d[f.k]; if (v != null && String(v).trim() && !(Array.isArray(v) && !v.length)) return; coda.push({ fig: (m.per || [])[0] || p.fig, mid, k: f.k, q: domandaCampo(f) }); }));
    if (!coda.length) { A.errore = "Questo modello è già compilato: puoi generarlo."; aggiorna(); return; }
    p.coll = p.coll || { coda: [], colleghi: [], fatti: [], modelli: [] };
    p.coll.attiva = true; p.coll.solo = mid; p.coll.coda = coda.slice(0, 25); if (!p.coll.modelli.includes(mid)) p.coll.modelli.push(mid);
    const M = msgsDi(pid); M.push({ r: "a", fig: coda[0].fig, t: `🎙️ Compiliamo insieme ${m.nome}: ti faccio ${p.coll.coda.length} domande, una alla volta. Rispondi a voce o scrivendo; di' «salta» se un dato non lo sai e «basta domande» per fermarti.`, d: Date.now() });
    put("ass_p_" + pid, M); salvaLista(); A.modulo = null; A.ptab = "chat"; prossimaDomanda(pid);
  }
  function prossimaDomanda(pid) {
    const p = pratica(pid); if (!p || !p.coll) return; const c = p.coll, M = msgsDi(pid);
    if (c.attiva && c.coda.length) {
      const d = c.coda[0]; M.push({ r: "a", fig: d.fig, t: "❓ " + d.q, dom: true, d: Date.now() }); put("ass_p_" + pid, M); aggiorna(); vaiUltimo();
      if (vocAuto()) leggi(d.q, pid + ":" + (M.length - 1), d.fig);
      const i = $("#ass-in"); if (i && !V.on) i.focus();
      return;
    }
    if (c.attiva && c.solo) { const mid = c.solo; c.attiva = false; delete c.solo; salvaLista(); if (MOD()[mid]) chiediIngresso(pid, { tipo: "doc", modo: "chat", fig: (MOD()[mid].per || [])[0] || p.fig, mid }, `📄 ${nomeFig((MOD()[mid].per || [])[0] || p.fig)}: «Abbiamo finito le domande per ${MOD()[mid].nome} (compilato ${completezza(p, mid) || "0%"}). Lo preparo?»`); return; }
    const nx = c.attiva && c.colleghi.find((x) => !c.fatti.includes(x.id));
    if (nx) {
      if (M.some((m) => m.req && m.req.stato === "attesa" && m.req.fig === nx.id)) return; // già in attesa di risposta
      chiediIngresso(pid, { tipo: "entra", modo: "colloquio", fig: nx.id, da: nx.da }, `🚪 ${nomeFig(nx.id)} bussa: «Posso entrare? ${nx.motivo || "Ho alcune domande per completare la pratica."}»`);
      return;
    }
    if (c.attiva && !M.some((m) => m.req && m.req.stato === "attesa" && m.req.tipo === "quadro")) chiediIngresso(pid, { tipo: "quadro", modo: "colloquio", fig: p.fig }, `🧭 ${nomeFig(p.fig)}: «Ho le informazioni che servono. Faccio il quadro finale con chi fa cosa?»`);
  }
  function rispostaColloquio(pid, testo) {
    const p0 = pratica(pid);
    if (p0 && p0.coll && eDomandaForte(testo) && !/^\s*(non (lo )?so|salta|passa|basta)/i.test(testo)) {
      // il cliente chiede qualcosa: rispondo per bene e poi riprendo la domanda lasciata in sospeso
      invia(testo, { dentroColloquio: true, cliente: true, tieniVoce: true }).then(() => { const M2 = msgsDi(pid); if (p0.coll.attiva && p0.coll.coda.length) { M2.push({ r: "v", k: "nota", t: "↩️ Riprendiamo il colloquio da dove eravamo", d: Date.now() }); put("ass_p_" + pid, M2); prossimaDomanda(pid); } });
      return;
    }
    const p = pratica(pid), c = p.coll, d = c.coda.shift(), M = msgsDi(pid);
    M.push({ r: "u", t: testo, d: Date.now() });
    if (/\b(basta|fine|chiudi(amo)?) (con le )?(domande|colloquio)\b/i.test(testo)) { c.coda = []; c.colleghi = []; }
    else if (/^\s*(non (lo )?so|salta|passa|dopo|non ce l'ho|non saprei)\b/i.test(testo)) M.push({ r: "v", k: "nota", t: "Domanda saltata: si completa più avanti", d: Date.now() });
    else if (d && d.mid && d.k) {
      const m = MOD()[d.mid], f = (m.sez || []).flatMap((s2) => s2.f).find((x) => x && x.k === d.k);
      if (f) { datiMod(p, d.mid)[d.k] = converti(f, testo); M.push({ r: "v", k: "nota", t: `✍️ ${m.nome} → ${f.l}`, d: Date.now() }); (p.fatti = p.fatti || []).push({ t: `${f.l}: ${String(testo).slice(0, 120)}`, fig: d.fig, d: Date.now() }); }
    } else if (d) { p.note = ((p.note || "") + `\n• ${d.q} → ${testo}`).trim(); M.push({ r: "v", k: "nota", t: "✍️ Annotato nelle note della pratica", d: Date.now() }); }
    p.agg = Date.now(); salvaLista(); put("ass_p_" + pid, M);
    prossimaDomanda(pid);
  }
  async function chiudiColloquio(pid) {
    const p = pratica(pid); if (!p || !p.coll) return; p.coll.attiva = false; salvaLista();
    const mods = p.coll.modelli.map((m) => `${MOD()[m].nome} (${completezza(p, m) || "0%"})`).join(", ");
    await invia(`Il colloquio con il cliente è finito. Con quello che ha detto e i dati raccolti nei moduli ricomponi il QUADRO per il cliente: 1) cosa abbiamo capito della sua situazione, 2) cosa facciamo e in che ordine, con chi se ne occupa ed enti coinvolti, 3) documenti che deve ancora portarci, 4) tempi e costi indicativi, 5) migliorie per risparmiare o fare prima. Documenti in preparazione: ${mods || "nessuno"}. In fondo una riga per ogni compito: COMPITO: <id del professionista> | <cosa fare> | <entro quando>`, { fig: p.fig, nascondi: true, intervento: "quadro finale", quadro: true, tieniVoce: true });
  }
  // ---------- accoglienza: riconosce il cliente, riprende il suo fascicolo o apre una nuova pratica nel posto giusto ----------
  const normN = (x) => String(x || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z ]/g, " ").replace(/\s+/g, " ").trim();
  // pulizia una tantum: nomi salvati con una parola di troppo presa dal parlato (es. "Pasquale Manna Devo")
  (() => { const NO = /^(devo|deve|dobbiamo|vorrei|volevo|vuole|ho|abbiamo|avrei|per|sono|buongiorno|buonasera|salve|grazie|allora|quindi|chiedo|serve|vengo)$/i; let cambi = false;
    CL.forEach((c) => { const w = String(c.nome || "").trim().split(/\s+/), vecchio = c.nome; while (w.length > 2 && NO.test(w[w.length - 1])) w.pop(); if (w.join(" ") !== vecchio) { c.nome = w.join(" "); cambi = true; PR.forEach((p) => { if (p.cliente === c.id && p.titolo.startsWith(vecchio)) p.titolo = c.nome + p.titolo.slice(vecchio.length).replace(/^\s*[–-]?\s*fare\s*$/i, " – pratica"); }); } });
    if (cambi) { salvaClienti(); salvaLista(); } })();
  setTimeout(() => { if (unisciDoppioni()) aggiorna(); }, 0);
  // nessun doppione in rubrica: stessa persona = stesso nome (anche invertito) e codice fiscale uguale o mancante
  function unisciDoppioni() {
    let uniti = 0;
    for (let i = 0; i < CL.length; i++) for (let j = CL.length - 1; j > i; j--) {
      const a = CL[i], b = CL[j], na = normN(a.nome), nb = normN(b.nome);
      const stessoNome = na && (na === nb || na === nb.split(" ").reverse().join(" ")), cfOk = !a.cf || !b.cf || a.cf.toUpperCase() === b.cf.toUpperCase();
      if (!(stessoNome && cfOk) && !(a.cf && b.cf && a.cf.toUpperCase() === b.cf.toUpperCase())) continue;
      Object.keys(b).forEach((k) => { if (k !== "id" && !a[k] && b[k]) a[k] = b[k]; });
      PR.forEach((p) => { if (p.cliente === b.id) p.cliente = a.id; });
      CL.splice(j, 1); uniti++;
    }
    if (uniti) { salvaClienti(); salvaLista(); }
    return uniti;
  }
  function trovaCliente(c) {
    if (c.cf) { const x = CL.find((y) => (y.cf || "").toUpperCase() === c.cf); if (x) return x; }
    if (!c.nome) return null;
    const n = normN(c.nome), inv = n.split(" ").reverse().join(" ");
    return CL.find((y) => { const m = normN(y.nome); return m === n || m === inv; }) || CL.find((y) => { const m = normN(y.nome); return n.split(" ").length >= 2 && (m.startsWith(n + " ") || n.startsWith(m + " ")); }) || null;
  }
  function trovaPratica(cl, testo) {
    const aperte = PR.filter((p) => p.cliente === cl.id && p.stato === "aperta");
    if (!aperte.length) return null;
    const parole = normN(testo).split(" ").filter((w) => w.length > 4 && !STOP.has(w)), nomeCl = normN(cl.nome).split(" ");
    const sc = aperte.map((p) => { const tx = normN(p.titolo + " " + (p.note || "") + " " + msgsDi(p.id).filter((m) => m.r === "u").slice(0, 3).map((m) => m.t).join(" ")); return { p, s: parole.filter((w) => !nomeCl.includes(w) && tx.includes(w.slice(0, Math.max(5, w.length - 2)))).length }; }).sort((a, b) => b.s - a.s || b.p.agg - a.p.agg);
    if (sc[0].s >= 2) return sc[0].p;
    if (aperte.length === 1 && /\b(stessa pratica|di prima|pratica di|modific|cambiar|aggiorn|integr|ancora per|torno per|di nuovo)/i.test(testo)) return aperte[0];
    return null;
  }
  // il cliente fa domande? (non solo "apri la pratica"): allora prima si risponde, in modo completo
  const RE_DOM = /\b(come (si fa|faccio|funziona|posso|devo)|quanto (costa|costano|pago|ci vuole|tempo|si paga|si risparmia)|quanti|quale|quali|quando|perch[eé]|posso|possiamo|si pu[oò]|serve|servono|devo|dobbiamo|bisogna|conviene|cosa (devo|serve|succede|cambia|comporta|rischio)|[eè]'? possibile|ho diritto|mi spetta|spetta|rischio|rischia|mi spieg|vorrei (sapere|capire)|mi dica|mi dite|che differenza|meglio)\b/i;
  const eDomanda = (t) => /\?/.test(t) || RE_DOM.test(t);
  // durante il colloquio: è una domanda del cliente solo se ha il punto interrogativo o comincia come una domanda
  const eDomandaForte = (t) => /\?\s*$|\?\s/.test(t) || /^\s*(ma\s+|e\s+|scusi,?\s+|senta,?\s+)?(come|quanto|quanti|quale|quali|quando|perch[eé]|posso|possiamo|si pu[oò]|serve|devo|dobbiamo|bisogna|conviene|cosa|[eè]'? possibile|ho diritto|mi spieg|vorrei (sapere|capire)|che differenza)\b/i.test(t);
  const ISTR_CLIENTE = "IL CLIENTE TI HA FATTO DELLE DOMANDE. Rispondi direttamente al cliente, dandogli del lei, in modo ESAUSTIVO e COMPLETO: individua tutte le domande (anche quelle implicite) e rispondi a ognuna, numerandole se sono più di una; spiega con parole semplici (se usi un termine tecnico spiegalo), con esempi concreti, cosa si può fare e cosa no, tempi, costi indicativi (tasse, diritti, onorari tipici se li conosci), rischi e sanzioni, documenti da preparare, enti coinvolti e alternative. Non rimandare la risposta e non sostituirla con domande: se mancano dati, rispondi per i casi più probabili e chiedi alla fine al massimo 2 dati. Chiudi con 'Come possiamo aiutarla noi': cosa fa lo studio per lui, quali professionisti coinvolgiamo e il primo passo concreto, con tono cordiale e senza insistere.";
  // ---------- 🏷️ titolo da progetto: l'IA legge l'inizio della pratica e scrive «Richiesta – oggetto – luogo», poi il cliente ----------
  const pulisciTitolo = (t) => String(t || "").split("\n").map((x) => x.trim()).find(Boolean)?.replace(/\{\{[^}]*\}\}|\[[^\]]*\]/g, "").replace(/^(?:titolo\s*:\s*)/i, "").replace(/^["«“*#\s]+|["»”*.\s]+$/g, "").replace(/(\s*[–-]\s*)+$/, "").replace(/\s*[–-]\s*[–-]\s*/g, " – ").replace(/\s{2,}/g, " ").trim().slice(0, 80) || "";
  async function titolaPratica(pid, forza, tent = 0) {
    const p = pratica(pid); if (!p || p.corso || !haIA() || (!forza && (p.titMan || p.titAuto)) || (A.titIn = A.titIn || {})[pid]) return false;
    if (get("ass_riservato", false)) return false; // 🔒 v229 modalità riservata: il testo della pratica non va alle IA online nemmeno per il titolo
    if (A.attesa) { if (tent < 20) setTimeout(() => titolaPratica(pid, forza, tent + 1), 4000); return false; } // aspetta che finisca la risposta in corso
    const conv = msgsDi(pid).filter((m) => (m.r === "u" || m.r === "a") && m.t).slice(0, 6).map((m) => (m.r === "u" ? "Richiesta: " : "Studio: ") + String(m.t).replace(/\s+/g, " ").slice(0, 500)).join("\n");
    const imm = p.imm || {}, luogo = [imm.indirizzo, imm.comune].filter(Boolean).join(", "), fig = (FIGURE.find((x) => x.id === p.fig) || {}).nome || "";
    const src = conv || p.note || ""; if (src.trim().length < 8) return null; // niente da leggere: resta il titolo che c'è
    const vecchio = A.lavoro; A.lavoro = pid; A.titIn[pid] = true;
    try {
      const r = await rispondi(`Professionista: ${fig}.${luogo ? " Immobile: " + luogo + "." : ""}\nInizio della pratica:\n${src}`, { senzaStoria: true,
        sistema: "Dai un TITOLO DA PROGETTO a questa pratica di uno studio tecnico, come lo scriverebbe un geometra sulla copertina della cartella: tipo di richiesta o di pratica + oggetto + luogo (Comune o località, se noto). Esempi: «Richiesta acquisto terreno agricolo – Sant'Arpino», «CILA ristrutturazione bagno – Aversa», «SCIA antincendio capannone – Marcianise», «Voltura catastale appartamento – Caserta», «Successione e volture – Maddaloni», «Consulenza sanatoria veranda – Caserta». Massimo 65 caratteri, italiano, iniziale maiuscola. NIENTE nomi di persone (il cliente lo aggiunge l'app), niente virgolette, emoji o punto finale. Non inventare dati che non ci sono (se manca il luogo, ometti il luogo). Rispondi SOLO con il titolo." });
      const t = pulisciTitolo(r.testo); if (t.length < 6 || /^(non |mi dispiace|errore)/i.test(t)) return false;
      const q = pratica(pid); if (!q || (!forza && q.titMan)) return false;
      const cl = cliente(q.cliente); q.titolo = t + (cl && cl.nome && !t.includes(cl.nome) ? " – " + cl.nome : ""); q.titAuto = Date.now(); if (forza) q.titMan = false; salvaLista(); aggiorna(); return true;
    } catch (e) { return false; } finally { if (A.lavoro === pid) A.lavoro = vecchio; delete A.titIn[pid]; }
  }
  window.titolaPratica = titolaPratica;
  // 🧱 MEMORIA A STRATI (v210, idea presa da billion-context, MIT): nelle pratiche lunghe i messaggi vecchi della chat
  // diventano riassunti brevi (fatti, decisioni, numeri, cose in sospeso); gli ultimi 12 restano interi.
  // Così i tecnici non scordano l'inizio della pratica e alle IA gratuite si manda meno testo (più richieste al giorno).
  // Il testo vero NON si cancella: resta nella pratica e la «ricerca nella storia» ritrova i passaggi esatti quando servono.
  const STRATO_N = 20, STRATI_MAX = 8;
  const SIS_STRATO = "Sei l'archivista di uno studio tecnico. Riassumi questo pezzo di conversazione di una pratica per chi la riprenderà tra mesi. Scrivi SOLO un elenco puntato breve (massimo 120 parole) con: fatti accertati, decisioni prese, numeri e date (importi, superfici, scadenze, protocolli), documenti chiesti o consegnati, cose ancora in sospeso. Non inventare niente, non commentare, non salutare. Lascia i segnaposto {{…}} esattamente come sono.";
  const msgsStoria = (pid) => msgsDi(pid).filter((m) => m.r !== "v" && !m.att && !m.nr && typeof m.t === "string" && m.t.trim());
  const finoStrati = (p) => ((p && p.strati) || []).reduce((x, s) => Math.max(x, s.fino || 0), 0);
  async function stratiPratica(pid, tent = 0) {
    if (!get("ass_strati", true) || get("ass_riservato", false)) return false; // 🔒 v229 riservata: la conversazione non va online nemmeno per il riassunto
    const p = pratica(pid); if (!p || !haIA() || (A.stratIn = A.stratIn || {})[pid]) return false;
    if (A.attesa) { if (tent < 20) setTimeout(() => stratiPratica(pid, tent + 1), 5000); return false; } // aspetta che finisca la risposta in corso
    const tutti = msgsStoria(pid), fino = finoStrati(p);
    const nuovi = tutti.slice(0, Math.max(0, tutti.length - 12)).filter((m) => (m.d || 0) > fino);
    if (nuovi.length < STRATO_N) return false;
    const blocco = nuovi.slice(0, STRATO_N);
    const testo = maschera(blocco.map((m) => (m.r === "u" ? "Utente: " : `[${nomeFig(m.fig || p.fig)}] `) + String(m.t).replace(/\s+/g, " ").slice(0, 900)).join("\n"), pid);
    const vecchio = A.lavoro; A.lavoro = pid; A.stratIn[pid] = true; let ok = false;
    try {
      const r = await rispondi(`PRATICA: ${titoloAnon(p)}\nPEZZO DI CONVERSAZIONE DA RIASSUMERE (${blocco.length} messaggi):\n${testo}`, { leggero: true, senzaStoria: true, sistema: SIS_STRATO });
      const t = String(r.testo || "").trim(); if (t.length < 20 || /^(non |mi dispiace|errore)/i.test(t)) return false;
      const q = pratica(pid); if (!q) return false;
      q.strati = [...(q.strati || []), { da: blocco[0].d, fino: blocco[blocco.length - 1].d, n: blocco.length, t: t.slice(0, 1400), liv: 1 }];
      // strato superiore: quando i riassunti sono troppi, i 4 più vecchi diventano uno solo (come gli strati di un archivio)
      if (q.strati.length > STRATI_MAX) {
        const vec = q.strati.slice(0, 4);
        try {
          const r2 = await rispondi(`PRATICA: ${titoloAnon(q)}\nRIASSUNTI DA UNIRE (dal più vecchio):\n${vec.map((s) => s.t).join("\n---\n")}`, { leggero: true, senzaStoria: true, sistema: SIS_STRATO.replace("questo pezzo di conversazione", "questi riassunti in uno solo").replace("120 parole", "160 parole") });
          const t2 = String(r2.testo || "").trim();
          if (t2.length >= 20) q.strati = [{ da: vec[0].da, fino: vec[vec.length - 1].fino, n: vec.reduce((x, s) => x + (s.n || 0), 0), t: t2.slice(0, 1800), liv: Math.max(...vec.map((s) => s.liv || 1)) + 1 }, ...q.strati.slice(4)];
        } catch (e) {}
      }
      salvaLista(); ok = true; return true;
    } catch (e) { return false; } finally { if (A.lavoro === pid) A.lavoro = vecchio; delete A.stratIn[pid]; if (ok) setTimeout(() => stratiPratica(pid), 3000); } // non rubare A.lavoro a una risposta partita nel frattempo // se restano altri pezzi vecchi, continua
  }
  window.stratiPratica = stratiPratica;
  // 🔎 ricerca nella storia (l'altra metà dell'idea di billion-context): se la domanda parla di qualcosa detto molto prima,
  // l'app ritrova da sola i passaggi esatti dei messaggi vecchi (senza IA, a parole chiave) e li passa al tecnico.
  const PAROLE_VUOTE = new Set("della delle dello degli quale quali quando quanto questo questa quello quella sono siamo hanno abbiamo avete fatto fare fatta come cosa perché perche anche ancora dopo prima sempre tutto tutti tutta molto poco però pero allora quindi oppure nella nelle negli sulla sulle dalla dalle alla alle allo agli puoi posso devo deve vorrei serve grazie ciao".split(" "));
  function cercaStoria(vecchi, domanda, pid) {
    const parole = [...new Set(String(domanda || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").split(/[^a-z0-9]+/).filter((w) => w.length >= 5 && !PAROLE_VUOTE.has(w)))];
    if (!parole.length || !vecchi.length) return "";
    const min = parole.length >= 3 ? 2 : 1;
    const trov = vecchi.map((m) => { const tx = String(m.t).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); const hit = parole.filter((w) => tx.includes(w)); return { m, tx, hit }; })
      .filter((x) => x.hit.length >= min).sort((a, b) => b.hit.length - a.hit.length || (b.m.d || 0) - (a.m.d || 0)).slice(0, 3);
    if (!trov.length) return "";
    const pezzi = trov.map(({ m, tx, hit }) => { const i = Math.max(0, tx.indexOf(hit[0]) - 150), s = String(m.t).replace(/\s+/g, " "); return `- ${m.d ? new Date(m.d).toLocaleDateString("it-IT") + " " : ""}${m.r === "u" ? "Utente" : nomeFig(m.fig)}: «${(i ? "…" : "") + s.slice(i, i + 450)}${s.length > i + 450 ? "…" : ""}»`; });
    return maschera(`\n\n=== PASSAGGI RITROVATI NELLA STORIA DELLA PRATICA (testo esatto di messaggi vecchi che c'entrano con la domanda: usali se servono) ===\n${pezzi.join("\n")}`, pid);
  }
  window.cercaStoria = cercaStoria;
  // una volta sola dopo l'aggiornamento: titoli da progetto anche per le pratiche già in corso (una richiesta all'IA per pratica, una alla volta).
  // Se l'IA non risponde (limite raggiunto, niente rete) si ferma e riprova alla prossima apertura dell'app.
  async function riordinaTitoliEsistenti() {
    if (get("ass_titoli_ok", false) || !haIA()) return;
    const L = PR.filter((p) => p.stato === "aperta" && !p.corso && !p.titMan && !p.titAuto);
    for (const p of L) { if ((await titolaPratica(p.id)) === false) return; }
    put("ass_titoli_ok", true);
  }
  setTimeout(() => { if (!window.__test_no_titoli) riordinaTitoliEsistenti(); }, 8000);
  // ---------- 💾 salvataggio di riserva, SENZA IA: la richiesta del cliente resta nella pratica anche se nessuna IA risponde ----------
  const RE_PRES = /(nuov[oa]\s+client|mi chiamo|il mio nome|nome e cognome|sono (?:il |la )?(?:signor|signora)|\{\{CLIENTE|\[nome\])/i;
  function partiRichiesta(testo) {
    const pulito = String(testo || "").replace(/\b(?:io\s+)?(?:sono\s+)?(?:un[ao]?\s+)?nuov[oa]\s+client[ea]\b[\s,]*/gi, "")
      .replace(/\b(?:mi chiamo|il mio nome (?:è|e)|nome e cognome\s*:?|sono (?:il signor[ea]?|la signora))\s+[^\s,.;:]+(?:\s+(?:de|di|del|della|la|lo|d')?\s*[^\s,.;:]+)?[\s,]*/gi, "")
      .replace(/\b[Ss]ono\s+(?:di nuovo\s+)?[A-ZÀ-Ý][a-zà-ÿ']+\s+(?:(?:De|Di|Del|Della|La|Lo|D')\s*)?[A-ZÀ-Ý][a-zà-ÿ']+[\s,]*/g, "")
      .replace(/\b(?:(?:vi|le|ti)\s+)?(?:do|affido|conferisco|vorrei dare|volevo dare)\s+(?:l'?\s*|un\s+)?incarico\s+(?:per|di)\s+/gi, "");
    return pulito.split(/[.!?;\n]+|:\s/).map((x) => x.replace(/^\s*(?:e\s+)?(?:buongiorno|buonasera|salve|ciao)\b[\s,!]*/i, "")
      .replace(/^\s*(?:(?:vi|le|ti)\s+(?:do|affido|conferisco|vorrei dare)\s+(?:l'|un\s+)?incarico\s+(?:per|di)\s+|vorrei\s+|volevo\s+|(?:ho|avrei)\s+bisogno\s+di\s+|mi\s+serve\s+)/i, "").trim())
      .filter((x) => x.length > 3 && !RE_PRES.test(x));
  }
  function titoloRiserva(testo) {
    const P = partiRichiesta(testo), ogg = /\b(?:deve|devo|vuole|vorrebbe|dobbiamo|bisogna|serve)\s+(?:fare\s+|realizzare\s+)?(.{4,60}?)(?:[.;]|$)/i.exec(testo);
    let t = P.length ? P.slice(0, 2).join(" – ") : ogg ? ogg[1] : "";
    t = t.replace(/\s+/g, " ").trim(); if (t.length > 70) t = t.slice(0, 70).replace(/\s+\S*$/, "") + "…";
    return t ? t[0].toUpperCase() + t.slice(1) : `Pratica del ${dataB(Date.now())}`;
  }
  // la richiesta del cliente va SUBITO nelle note e nella memoria della pratica (sul telefono): non dipende da nessuna IA
  function ricordaRichiesta(p, testo, ripresa) {
    if (!p || !String(testo || "").trim()) return;
    const quando = new Date().toLocaleDateString("it-IT"), t = String(testo).trim().slice(0, 1500);
    if (!(p.note || "").includes(t)) p.note = ((p.note || "").trim() + `\n${ripresa ? "• Nuova richiesta" : "• Richiesta del cliente"} (${quando}): ${t}`).trim();
    const P = partiRichiesta(testo), sint = (P.join("; ") || t).replace(/\s+/g, " ").slice(0, 200);
    p.fatti = p.fatti || [];
    if (sint && !p.fatti.some((x) => x.t.endsWith(sint))) p.fatti.push({ t: (ripresa ? "Nuova richiesta: " : "Richiesta del cliente: ") + sint, fig: p.fig, d: Date.now(), auto: true });
    p.agg = Date.now(); salvaLista();
  }
  window.ricordaRichiesta = ricordaRichiesta;
  async function accogli(testo, opz = {}) {
    const { c } = estraiDati(testo), cl = trovaCliente(c), ripresa = cl ? trovaPratica(cl, testo) : null;
    A.acc = false; A.imparare = false; A.ptab = "chat"; A.bozza = ""; A.errore = ""; A.filtro = "aperta"; A.accTesto = "";
    let p = ripresa, annuncio, incerto = false;
    if (p) {
      A.aperta = p.id; A.fig = p.fig;
      const M = msgsDi(p.id); M.push({ r: "v", k: "ripreso", t: `Fascicolo ripreso: ${p.titolo.includes(cl.nome) ? p.titolo : cl.nome + " · " + p.titolo}`, d: Date.now() }); put("ass_p_" + p.id, M);
      annuncio = `Bentornato. Riprendo la pratica: ${p.titolo.replace(cl.nome + " – ", "")}.`;
    } else {
      const sm = smista(testo); p = { id: nuovoId(), fig: sm.fig, team: sm.team, titolo: "", titNuova: true, note: "", stato: "aperta", creata: Date.now(), agg: Date.now(), n: 0, ult: "", imm: {} };
      if (cl) p.cliente = cl.id;
      PR.push(p); salvaLista(); A.aperta = p.id; A.fig = sm.fig;
      incerto = !sm.certo;
      if (cl) { const M = msgsDi(p.id); const n = PR.filter((x) => x.cliente === cl.id).length; M.push({ r: "v", k: "ripreso", t: `Nuova pratica nel fascicolo di ${cl.nome} (${n} in tutto)`, d: Date.now() }); put("ass_p_" + p.id, M); }
      annuncio = `Entra ${(FIGURE.find((x) => x.id === p.fig) || {}).nome}.`;
    }
    annota(p.id, testo);
    if (!ripresa) { const cl2 = cliente(p.cliente); p.titolo = ((cl2 && cl2.nome ? cl2.nome + " – " : "") + titoloRiserva(testo)).trim(); }
    ricordaRichiesta(p, testo, !!ripresa);
    p.agg = Date.now(); salvaLista();
    // v225: parole non riconosciute → sceglie la segreteria con l'IA. Prima la richiesta è già salvata e il cliente è in rubrica (così il nome viene mascherato)
    if (incerto && haIA()) { aggiorna(); const id = await sceltaTecnicoIA(testo, p.id); if (id && id !== p.fig) { p.fig = id; p.team = []; if (A.aperta === p.id) A.fig = id; (p.fatti || []).forEach((x) => { if (x.auto) x.fig = id; }); salvaLista(); annuncio = `Entra ${(FIGURE.find((x) => x.id === id) || {}).nome}.`; } }
    if (opz.voce) V.conv = true;
    aggiorna(); window.scrollTo(0, 0);
    if (vocAuto()) leggi(annuncio, "annuncio", p.fig);
    const domanda = eDomanda(testo);
    if (domanda && haIA()) {
      // prima la risposta completa alle domande del cliente, poi (se attivo) il colloquio per raccogliere i dati
      invia(testo, { pid: p.id, tieniVoce: true, cliente: true }).then(() => { if (!ripresa && get("ass_coll", true) && puoFig(p.fig, "coll") && A.aperta === p.id) apriColloquio(p.id, p.fig, testo, null, true).then(() => titolaPratica(p.id)); else if (!ripresa) titolaPratica(p.id); });
    } else if (!ripresa && get("ass_coll", true) && puoFig(p.fig, "coll") && haIA()) {
      const M = msgsDi(p.id), um = { r: "u", t: testo, d: Date.now(), att: true }; M.push(um); put("ass_p_" + p.id, M); aggiorna();
      apriColloquio(p.id, p.fig, testo).then((ok) => { if (!ok) { invia(testo, { pid: p.id, tieniVoce: true, uD: um.d }); } else { delete um.att; put("ass_p_" + p.id, M); titolaPratica(p.id); } });
    } else invia(testo, { pid: p.id, tieniVoce: true, cliente: domanda });
  }
  const nuovoClienteVoce = (testo) => accogli(testo, { voce: true });
  async function riascolta(pid) {
    if (!V.conv || A.aperta !== pid || A.attesa) return;
    for (let k = 0; k < 600 && parlando(); k++) await new Promise((r) => setTimeout(r, 500));
    if (!V.conv || A.aperta !== pid || A.attesa || V.rec) return;
    detta("ass-in", (x) => { if (/\b(fine|chiudi(amo)?|termina) (la )?riunione\b|\babbiamo finito\b/i.test(x)) chiudiRiunione(); else invia(x); });
  }
  async function chiudiRiunione() {
    const pid = A.aperta, p = pratica(pid); V.conv = false; if (V.rec) V.rec.stop(); if (!p) return;
    if (p.coll) { p.coll.attiva = false; p.coll.coda = []; salvaLista(); }
    await invia(`Fine della riunione. Redigi il VERBALE come un verbalizzante attento, senza perdere nulla di quanto detto: 1) dati e fatti dichiarati dal cliente (usa i segnaposto per i dati personali e dell'immobile), 2) cosa chiede il cliente e obiettivi, 3) decisioni prese e soluzione scelta (procedura, norma, tecnica più adatta, enti coinvolti: catasto, Agenzia delle Entrate, Comune, Genio Civile…), 4) per OGNI professionista che ha partecipato: la sua checklist di cosa fare e cosa deve preparare per il collega dell'altra stanza, 5) documenti da chiedere al cliente, 6) dati ancora mancanti. In fondo una riga per ogni compito, esattamente così: COMPITO: <id del professionista> | <cosa fare> | <entro quando>`, { fig: p.fig, nascondi: true, intervento: "verbale della riunione", quadro: true, verbale: true });
    if (vocAuto()) leggi("Riunione chiusa. Il verbale e le checklist di ognuno sono nella pratica.", "chiusura");
  }

  // ---------- 📂 FALDONE CHE SI LEGGE DA SOLO (v203): ogni documento caricato viene letto sul telefono (niente esce),
  // messo nella cartella giusta in base a cosa c'è scritto, e le date con «scadenza / entro / valido fino» diventano compiti,
  // con la riga del documento come prova. Un documento alla volta, ogni 2 minuti, solo con l'app aperta.
  const CAT_TESTO = [["Catasto", /visura (catastale|per immobile|per soggetto)|planimetria catastale|ufficio provinciale.{0,20}territorio|categoria\s+[A-F]\/\d|rendita catastale/i],
    ["Titoli edilizi e urbanistica", /permesso di costruire|segnalazione certificata|\bS\.?C\.?I\.?A\b|\bC\.?I\.?L\.?A\b|certificato di destinazione urbanistica|agibilit|condono|sanatoria/i],
    ["Identità e deleghe", /carta d.identit|repubblica italiana.{0,40}(identit|patente)|codice fiscale.{0,30}tessera|delega|procura speciale/i],
    ["Contratti e atti", /\bnotaio\b|compravendita|contratto di (locazione|appalto|comodato)|preliminare di vendita|repertorio n/i],
    ["Certificazioni e impianti", /attestato di prestazione energetica|dichiarazione di conformit|D\.?M\.? 37\/2008|libretto di impianto|certificato di prevenzione incendi/i],
    ["Corrispondenza ed enti", /\bprot(ocollo)?\.? ?n|posta elettronica certificata|si comunica|oggetto:|preavviso di rigetto|richiesta di integrazione/i]];
  const RE_DATA = /\b(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})\b/g, RE_SCAD = /scad|entro\b|valid[oa] fino|fino al|termine|rinnov|decadenz|da presentare|da integrare|giorni dalla/i;
  function analizzaTesto(d, testo) {
    const out = { cat: null, date: [] };
    if (!d.cat || ["Altro", "Foto e sopralluogo", "Da software"].includes(catDa(d))) { const c = CAT_TESTO.find(([, re]) => re.test(testo)); if (c) out.cat = c[0]; }
    const oggi = ymd(new Date());
    testo.split("\n").map((r) => r.replace(/\s+/g, " ").trim()).filter((r) => RE_SCAD.test(r)).forEach((r) => { let m; RE_DATA.lastIndex = 0;
      while ((m = RE_DATA.exec(r))) { const dd = `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`; if (dd >= oggi && dd < "2100" && !out.date.some((x) => x.d === dd)) out.date.push({ d: dd, riga: r.slice(0, 200) }); } });
    return out;
  }
  async function leggiFaldoneUno() {
    if (A.faldLegge || !window.ATTREZZI_S || !window.ATTREZZI_S.testoDi || get("ass_fald_auto", "si") !== "si") return;
    A.faldLegge = true;
    try {
      for (const p of PR.filter((x) => x.stato === "aperta")) {
        const D = (await docsDi(p.id).catch(() => [])) || [];
        const d = D.find((x) => !x.letto && x.blob && x.size < 15e6 && (/pdf/.test(x.mime || "") || (/^image\//.test(x.mime || "") && !x.priv && catDa(x) !== "Foto e sopralluogo")));
        if (!d) continue;
        let testo = ""; try { testo = d.testo || await window.ATTREZZI_S.testoDi(d.blob, d.mime); } catch (e) { testo = ""; }
        const an = analizzaTesto(d, testo || "");
        d.letto = Date.now(); if (testo && !d.testo) d.testo = testo.slice(0, 20000); if (an.cat) { d.cat = an.cat; d.catAuto = true; }
        await addDoc(d);
        if (an.date.length) {
          p.compiti = p.compiti || [];
          an.date.slice(0, 3).forEach((x) => { if (!p.compiti.some((c) => c.d === x.d && c.da === d.id)) p.compiti.push({ t: `Scadenza da «${d.nome}»: ${x.riga.slice(0, 120)}`, d: x.d, da: d.id, prova: x.riga, auto: true }); });
          (p.fatti = p.fatti || []).push({ t: `Letto «${d.nome}»: ${an.date.length} date di scadenza messe nei compiti`, fig: p.fig, d: Date.now() }); salvaLista();
        }
        if (A.docs[p.id]) await caricaDocs(p.id);
        break; // uno alla volta
      }
    } catch (e) { problema("Lettura automatica del Faldone", e); } finally { A.faldLegge = false; }
  }
  setTimeout(() => { if (!window.Leggera()) leggiFaldoneUno(); }, 45000); setInterval(() => { if (!document.hidden && !window.Leggera()) leggiFaldoneUno(); }, 120000);
  window._leggiFaldone = leggiFaldoneUno;
  // ---------- ATTREZZI DI CANTIERE (modulo attrezzi.js) ----------
  const { schemaNelFaldone, apriSegna, chiudiSegna, difettiFoto, schemaSVG, aggiungiFotoSopr, apriFirma, calcolaRilievo, caricaPdfjs, caricaTesseract, chiudiFirma, consegnaDocx, creaDocx, exifInfo, intestaDocx, leggiDocumento, leggiPDF, micT, ocrBlob, parseRilievo, posizioneTelefono, prepOCR, renderAttrezzi, righeRilievo, rimpicciolisci, salvaCampo, salvaOCR, testoPDF, tiffInfo, totRilievo, verbaleInBella, verbaleSopralluogo, zipStore, sopr, urlDoc, f2r, CATN } = window.creaAttrezzi({ A, V, $, esc, pratica, cliente, salvaLista, salvaListaPresto, aggiorna, addDoc, caricaDocs, nuovoId, estraiDati, annota, rispondi, compila });
  // testo in markdown -> blocchi per il Word vero (.docx) con la carta intestata dello Studio
  function mdBlocchi(testo) {
    const R = String(testo || "").replace(/\s?\[[NAB]\d+\]/g, "").split(/\r?\n/), B = []; let tab = null, primo = true;
    const fineTab = () => { if (tab && tab.length) B.push({ tab: tab.map((r) => r.slice(0, tab[0].length).concat(Array(Math.max(0, tab[0].length - r.length)).fill(""))) }); tab = null; };
    for (const raw of R) { const r = raw.trim();
      if (/^\|.*\|$/.test(r)) { if (/^\|[\s:|-]+\|$/.test(r)) continue; (tab = tab || []).push(r.slice(1, -1).split("|").map((c) => c.trim().replace(/\*\*/g, ""))); continue; }
      fineTab(); if (!r) continue;
      const h = /^#{1,4}\s+(.+)$/.exec(r) || /^\*\*([^*]{3,120})\*\*:?$/.exec(r);
      if (primo && (h || (/^[A-ZÀ-Ü0-9 '’.,()\-–/]{6,110}$/.test(r) && !/^\d+[.)]/.test(r)))) { B.push({ titolo: (h ? h[1] : r).replace(/\*\*/g, "") }); primo = false; continue; }
      primo = false;
      if (h) B.push({ h: h[1].replace(/\*\*/g, "") }); else B.push({ p: r });
    }
    fineTab(); return B;
  }
  async function docxDa(testo) { return creaDocx(mdBlocchi(testo)); }
  async function scaricaWord(testo, titolo) {
    const p = pratica(A.aperta) || { titolo: "documento" }, blob = await docxDa(testo);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${nomeFile(titolo || p.titolo)} - ${new Date().toISOString().slice(0, 10)}.docx`;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    window.__ultimoDocx = blob;
  }
  const pausa = (ms) => new Promise((r) => setTimeout(r, ms));
  async function riunione(testo) {
    testo = (testo || "").trim(); const pid = A.aperta, p = pratica(pid);
    if (!testo) { A.errore = "Scrivi prima il problema da discutere in riunione."; aggiorna(); return; }
    if (A.attesa || !p) return;
    A.errore = ""; A.bozza = ""; A.attesa = true; A.annullato = false; A.inCorso = "🤝 Riunione: " + testo; A.docInCorso = null; A.passo = "Il coordinatore sceglie chi chiamare…"; A.inPratica = pid; aggiorna();
    const M = msgsDi(pid), inizio = M.length;
    try {
      const elenco = FIGURE.map((x) => `${x.id}: ${x.nome} (${x.ruolo.split(":")[0]})`).join("\n");
      const c = await rispondi(`Problema da discutere: ${testo}`, { leggero: true, sistema: `Sei il COORDINATORE di uno studio professionale associato in provincia di Caserta. Professionisti disponibili:\n${elenco}\nDecidi quali servono davvero per il problema (da 2 a 4) tenendo conto della conversazione della pratica. Rispondi SOLO con JSON valido, senza testo né \`\`\`: {"figure":[{"id":"…","perche":"cosa deve valutare, max 15 parole"}]}` });
      let chi = []; try { chi = jsonOk(c.testo).figure || []; } catch {}
      chi = chi.filter((x) => FIGURE.some((f) => f.id === x.id)).slice(0, 4);
      if (!chi.length) chi = squadra(p).slice(0, 3).map((id) => ({ id, perche: "" }));
      M.push({ r: "u", t: "🤝 Riunione: " + testo, d: Date.now(), riu: true });
      const pareri = [];
      for (const x of chi) {
        if (A.annullato) throw new Error("ANNULLATO");
        const fx = FIGURE.find((f) => f.id === x.id);
        passo(`${fx.ic} ${fx.nome} sta dando il suo parere (${pareri.length + 1}/${chi.length})…`);
        await pausa(600);
        const r = await rispondi(`RIUNIONE DI STUDIO. Problema: ${testo}\nTi è stato chiesto di valutare: ${x.perche || "il tuo ambito"}.${pareri.length ? "\nPareri dei colleghi finora:\n" + pareri.map((q) => `- ${q.nome}: ${q.t.slice(0, 900)}`).join("\n") : ""}\nDai il tuo parere dal tuo punto di vista professionale, in modo concreto e breve (massimo 220 parole): rischi, adempimenti, costi, opportunità, cosa serve da te. Non ripetere quello che hanno già detto i colleghi.`, { fig: x.id, cerca: testo, storia: -6 });
        const ec = estraiCoinv(r.testo);
        pareri.push({ nome: fx.nome, t: ec.testo });
        M.push({ r: "a", fig: x.id, riu: true, t: ec.testo, mod: r.modello, tr: { news: r.trovati.news.map((n) => ({ id: n.id, titolo: n.titolo })), atti: [], bandi: [] } });
        p.team = [...new Set([...(p.team || []), x.id])];
        put("ass_p_" + pid, M); if (vocAuto() && A.aperta === pid) leggi(ec.testo, pid + ":" + (M.length - 1), x.id); aggiorna();
      }
      passo("Il coordinatore prepara la sintesi e divide i compiti…"); await pausa(600);
      const s = await rispondi(`Problema: ${testo}\nPareri emersi:\n${pareri.map((q) => `[${q.nome}] ${q.t}`).join("\n\n")}`, { sistema: `Sei il COORDINATORE dello studio associato. Scrivi la SINTESI DELLA RIUNIONE in italiano: 1) la soluzione consigliata in 2-4 frasi, 2) eventuali punti in cui i colleghi non concordano e come decidere, 3) i passi in ordine. Poi elenca i compiti, uno per riga, esattamente così:\nCOMPITO: <id professionista o io> | <cosa fare> | <entro quando>\nId validi: ${FIGURE.map((x) => x.id).join(", ")}, io (l'utente).` });
      const comp = [];
      const sint = s.testo.replace(/^\s*\**COMPITO:?\**\s*([a-z_]+)\s*\|\s*([^|\n]+?)\s*(?:\|\s*(.+))?$/gim, (x, id, t, q) => { comp.push({ cr: Date.now(), fig: FIGURE.some((f) => f.id === id.toLowerCase()) ? id.toLowerCase() : "", t: t.trim().slice(0, 160), q: (q || "").trim().slice(0, 60), ok: false }); return ""; }).trim();
      M.push({ r: "a", fig: p.fig, riu: true, sintesi: true, t: sint + (comp.length ? `\n\n**${comp.length} compiti** aggiunti nella scheda ✅ Compiti.` : ""), mod: s.modello });
      p.compiti = [...(p.compiti || []), ...comp]; p.agg = Date.now(); p.n = M.length; p.ult = "Riunione: " + testo; salvaLista();
      put("ass_p_" + pid, M); A.scorri = true;
      if (vocAuto() && A.aperta === pid) leggi(sint, pid + ":" + (M.length - 1), p.fig);
    } catch (e) {
      A.errore = e.message === "ANNULLATO" ? "Riunione interrotta: i pareri già dati restano salvati." : e.stato === 429 ? "Limite gratuito di Google raggiunto durante la riunione: i pareri già dati restano salvati, riprova più tardi." : "Errore: " + e.message;
      put("ass_p_" + pid, M);
      if (M.length === inizio) A.bozza = testo;
    }
    A.attesa = false; A.inPratica = null; aggiorna();
  }
  // ---------- ⚖️ DECISIONE A 4 VOCI (idea «council» di ECC): quattro punti di vista indipendenti, poi il consiglio finale ----------
  // ogni voce NON legge le altre (così nessuno si fa trascinare dal primo che parla) e, se ci sono più IA gratuite, ognuna parte da un'IA diversa
  const VOCI4 = [
    ["👍", "A favore", "Sostieni la strada che ti sembra migliore per il cliente: spiega perché conviene, cosa si guadagna o si risparmia, con norme e numeri."],
    ["🤨", "Scettico", "Metti in dubbio le premesse: il problema è posto bene? C'è una strada più semplice, più economica o che nessuno ha considerato? Quale dato manca per decidere?"],
    ["🛠️", "Pratico", "Guarda la realtà dello studio e del cliente: tempi veri degli uffici (Comune, Catasto, ASL, VVF…), costi, documenti da raccogliere, cosa si riesce a fare davvero e in che ordine."],
    ["⚠️", "Rischi", "Cerca cosa può andare storto: sanzioni, dinieghi, responsabilità del tecnico, contestazioni, scadenze perse, bonus revocati. Per ogni rischio di' come evitarlo."],
  ];
  async function quattroVoci(testo) {
    testo = (testo || "").trim(); const pid = A.aperta, p = pratica(pid);
    if (!testo) { A.errore = "Scrivi prima la scelta da decidere (es. «CILA o SCIA per questo intervento?»)."; aggiorna(); return; }
    if (A.attesa || !p) return;
    const fin = !!(window.Finanza && (window.Finanza.eFin(A.fig) || window.Finanza.eFin(p.fig))), figQ = fin ? (window.Finanza.eFin(A.fig) ? A.fig : p.fig) : p.fig, V4 = fin ? window.Finanza.VOCI : VOCI4, titoloT = fin ? "📈 Tavolo d'investimento" : "⚖️ Decisione a 4 voci";
    A.errore = ""; A.bozza = ""; A.attesa = true; A.annullato = false; A.lavoro = pid; A.inCorso = titoloT + ": " + testo; A.docInCorso = null; A.inPratica = pid; aggiorna();
    const M = msgsDi(pid), inizio = M.length, pratTxt = maschera(testoPratica(p), pid).replace(/\s+/g, " ").slice(0, 1800), pareri = [];
    try {
      M.push({ r: "u", t: titoloT + ": " + testo, d: Date.now(), riu: true });
      for (const [k, [ic, nome, lente]] of V4.entries()) {
        if (A.annullato) throw new Error("ANNULLATO");
        passo(`${ic} Parla la voce «${nome}» (${k + 1}/4)…`);
        const r = await rispondi(`DECISIONE DA PRENDERE: ${testo}\n\nPRATICA: ${pratTxt}`, { fig: figQ, senzaStoria: true, giro: k, cerca: testo, istr: `Partecipi a ${fin ? "un TAVOLO D'INVESTIMENTO a 4 voci" : "una DECISIONE A 4 VOCI"} come voce «${nome}». ${lente}\nNon conosci i pareri delle altre voci: ragiona da solo. Massimo 180 parole, concreto, con norme e numeri quando li sai (se non sei sicuro scrivi «da verificare»). Chiudi con una riga «Voto: <la strada che sceglieresti>».` });
        const ec = estraiCoinv(r.testo);
        pareri.push({ nome, t: ec.testo, mod: r.modello });
        M.push({ r: "a", fig: figQ, riu: true, voce: `${ic} ${nome}`, t: ec.testo, mod: r.modello, d: Date.now(), tr: { news: r.trovati.news.map((n) => ({ id: n.id, titolo: n.titolo })), atti: [], bandi: [] } });
        put("ass_p_" + pid, M); aggiorna();
      }
      passo("Il coordinatore mette a confronto le 4 voci e scrive il consiglio finale…");
      const s = await rispondi(`DECISIONE: ${testo}\n\nLE 4 VOCI:\n${pareri.map((q) => `[${q.nome}] ${q.t}`).join("\n\n")}`, { senzaStoria: true, sistema: ((fin ? window.Finanza.COORD : "") || `Sei il COORDINATORE di uno studio tecnico in provincia di Caserta. Hai sentito 4 voci indipendenti (A favore, Scettico, Pratico, Rischi) su una decisione. Scrivi in italiano semplice:\n**Consiglio finale:** la strada consigliata in 2-3 frasi;\n**Su cosa sono d'accordo:** 1-3 punti;\n**Dove non sono d'accordo e chi ha ragione:** 1-3 punti, spiegando perché;\n**Cosa ci farebbe cambiare idea:** 1-2 dati o fatti da verificare;\n**Primi passi:** al massimo 3, in ordine.\nNon inventare norme: se le voci si contraddicono su un dato, scrivi «da verificare».` + istrAnagrafica(pid)) });
      M.push({ r: "a", fig: figQ, riu: true, sintesi: true, voce: "⚖️ Consiglio finale", t: s.testo, mod: s.modello, d: Date.now() });
      p.agg = Date.now(); p.n = M.length; p.ult = titoloT.replace(/^\S+\s/, "") + ": " + testo; salvaLista(); put("ass_p_" + pid, M); A.scorri = true;
    } catch (e) {
      A.errore = e.message === "ANNULLATO" ? "Decisione interrotta: le voci già sentite restano salvate." : e.stato === 429 ? "Limite delle IA gratuite raggiunto: le voci già sentite restano salvate, riprova più tardi." : "Errore: " + e.message;
      put("ass_p_" + pid, M); if (M.length === inizio) A.bozza = testo;
    }
    A.attesa = false; A.inPratica = null; A.lavoro = null; aggiorna(); prossimoInCoda();
  }
  const daBlob = (b) => new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => ok(null); r.readAsDataURL(b); });
  // v261: la copia si costruisce in un punto solo. «inline» = gli allegati dentro il file .json (copia semplice di prima);
  // senza «inline» gli allegati restano file separati (per il backup completo in .zip: nessun file enorme in memoria)
  async function costruisciBackup(inline) {
    const docs = [], blobs = {};
    try { for (const p of [...PR, { id: "_tg" }, { id: "_cond" }]) for (const d of (await docsDi(p.id)) || []) { const { blob, ...m } = d; if (inline) docs.push({ ...m, dataUrl: blob ? await daBlob(blob) : null }); else { docs.push({ ...m, file: blob ? "allegati/" + d.id : null }); if (blob) blobs["allegati/" + d.id] = blob; } } } catch (e) {}
    const imp = {}; ["ass_imparare", "ass_imp_ign", "ass_vimp", "ass_voce", "ass_auto", "ass_entrano", "ass_coll", "ass_cervello", "ass_cervello_arch", "ass_giardiniere", "ass_doppio", "ass_parere", "ass_traguardi", "ass_strati", "ass_tg_fare", "ass_tg_sosp", "ass_lezioni", "ass_lez_tel", "ass_cond", "tema", "ver_firma", "ver_tab", "ver_fondi", "home_w", "home_prof", "calc_storia", "ass_sopr", "ass_conf", "ass_dossier", "ass_missioni", "ass_appr", "ass_cantieri", "ass_incarichi", "ass_famiglia", "ass_pia_cap", "ass_esami_storia", "ass_esame_auto", "ass_fin_prof", "ass_adatta", "ass_riservato", "ass_esami", "loc_scelto", "loc_staff", "ass_livello", "ass_ricette", "ass_fatti", "ass_ore", "ass_reg_mest", "ass_listino", "ass_regole", "ass_cassaforte", "ass_cass_stato", "mappa_off_conf", "mappa_off_zone", "loc_banco", "loc_grande_mod"].forEach((k) => { const v = localStorage.getItem(k); if (v != null) imp[k] = v; });
    const dati = { app: "Rassegna-assistenti", v: 2, data: new Date().toISOString(), pratiche: PR.map((p) => ({ ...p, messaggi: msgsDi(p.id) })), clienti: CL, tecnico: tecnico(), documenti: docs, impostazioni: imp };
    return { dati, blobs };
  }
  async function esporta() {
    const { dati } = await costruisciBackup(true);
    put("ass_ultimo_backup", Date.now()); if (window.Registro) Registro.annota("copia", "Copia di sicurezza fatta");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(dati)], { type: "application/json" }));
    a.download = `pratiche-assistenti-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  // v261: stesso ripristino per il .json e per il .zip: «blobDi(x)» restituisce l'allegato (da dataUrl o da file dello zip)
  async function applicaBackup(d, blobDi) {
    let n = 0;
    for (const p of d.pratiche) {
      if (!p.id || !p.fig || PR.some((x) => x.id === p.id)) continue;
      const { messaggi, ...meta } = p;
      put("ass_p_" + p.id, messaggi || []); PR.push(meta); n++;
    }
    for (const c of d.clienti || []) if (c.id && !cliente(c.id)) CL.push(c);
    for (const x of d.documenti || []) { try { const b = await blobDi(x); if (!b) continue; const { dataUrl, file, ...m } = x; await addDoc({ ...m, blob: b }); } catch (e) {} }
    Object.entries(d.impostazioni || {}).forEach(([k, v]) => { if (localStorage.getItem(k) == null) localStorage.setItem(k, v); });
    salvaClienti(); if (d.tecnico && !Object.keys(tecnico()).length) put("ass_tecnico", d.tecnico);
    salvaLista(); aggiorna(); return n;
  }
  async function importa(file) {
    try {
      const d = JSON.parse(await file.text());
      if (!d || !Array.isArray(d.pratiche)) throw new Error();
      const n = await applicaBackup(d, async (x) => (x.dataUrl ? await (await fetch(x.dataUrl)).blob() : null));
      alert(`Ripristinate ${n} pratiche.`);
    } catch { alert("File non valido: scegli una copia di sicurezza delle pratiche."); }
    aggiorna();
  }
  window.BackupApi = { costruisci: costruisciBackup, applica: applicaBackup };

  const ridisegna = () => { A.sporco = false; const y = window.scrollY; aggiorna(); window.scrollTo(0, y); };
  // ridisegna i totali solo quando si esce dai campi (così il cursore non salta mentre si scrive)
  document.addEventListener("focusout", () => setTimeout(() => { const a = document.activeElement; if (A.sporco && !(a && /INPUT|TEXTAREA|SELECT/.test(a.tagName))) ridisegna(); }, 60));
  window.apriCalcoli = () => { azzeraSez(); A.calcoli = true; A.rubrica = false; A.aperta = null; A.tutte = true; };
  setTimeout(() => { studioQuotidiano(false).catch((e) => problema("Studio quotidiano e riunione del caffè", e)); }, 8000);
  setTimeout(() => { try { quandoLibero(() => giardiniere(false)); } catch (e) {} }, 25000);
  window.studioQuotidiano = studioQuotidiano;
  window.renderAssistenti = render; window.aggiornaStudio = aggiorna; window.esportaStudio = () => esporta().then(() => aggiorna()).catch((e) => { problema("Copia di sicurezza", e); A.errore = "Copia di sicurezza non riuscita: " + e.message; aggiorna(); });
  document.addEventListener("input", (e) => {
    if (e.target.id === "ass-sq-in") { A.sqIn = e.target.value; A.sqApri = true; return; }
    if (e.target.id === "ass-cerca-st") { if (!A.cerca) TUTTI_DOCS = null; A.cerca = e.target.value; A.cercaTutti = null; clearTimeout(A._tc); A._tc = setTimeout(() => { aggiorna(); const i = $("#ass-cerca-st"); if (i) { i.focus(); const L = i.value.length; i.setSelectionRange(L, L); } }, 250); return; }
    if (e.target.id === "ass-tariffa") { put("ass_tariffa", e.target.value.trim()); return; }
    if (e.target.dataset && e.target.dataset.st && e.target.dataset.st !== "firmaAuto") { (A.stileTmp = A.stileTmp || {})[e.target.dataset.st] = e.target.value; const pv = $("#ass-stprev"); if (pv) pv.innerHTML = anteprimaStile(A.stileTmp); return; }
    if (e.target.id && /^ass-t-/.test(e.target.id)) { salvaCampo(e.target.id, e.target.value); return; }
    if (e.target.id === "ass-in" || e.target.id === "ass-acc-in") { if (e.target.id === "ass-in") A.bozza = e.target.value; else A.accTesto = e.target.value; aggiornaBarra(e.target); return; }
    if (e.target.dataset && e.target.dataset.cpatt !== undefined) { const p = pratica(A.aperta); if (p) { (p.comp = p.comp || {}).patt = e.target.value; salvaListaPresto(); } return; }
    if (e.target.dataset && (e.target.dataset.mf || e.target.dataset.mt)) { salvaCampoMod(e.target); return; }
    if (e.target.dataset && (e.target.dataset.cv || e.target.dataset.cs || e.target.dataset.cq || e.target.dataset.ca || e.target.dataset.car || e.target.dataset.co || e.target.dataset.cop || e.target.dataset.sal || e.target.dataset.salq)) { salvaCampoComputo(e.target); aggiornaComputoDom(); return; } if (e.target.id === "ass-rq") { A.rq = e.target.value; aggiorna(); const i = $("#ass-rq"); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } return; } if (e.target.id === "ass-in") A.bozza = e.target.value; if (e.target.id === "ass-tit") A.nuovoTit = e.target.value; });
  document.addEventListener("change", async (e) => {
    if (e.target.dataset && e.target.dataset.assWmod !== undefined) { try { localStorage.setItem("dett_modello", e.target.value); } catch (x) {} A.whisperPrep = ""; aggiorna(); return; }
    if (e.target.dataset && e.target.dataset.cpatt !== undefined) { salvaLista(); ridisegna(); return; }
    if (e.target.dataset && (e.target.dataset.mf || e.target.dataset.mc)) { salvaCampoMod(e.target); return; }
    if (e.target.dataset && e.target.dataset.anvoce !== undefined) { A.anVoce = +e.target.value; aggiorna(); return; }
    if (e.target.dataset && (e.target.dataset.cv || e.target.dataset.cs || e.target.dataset.cq || e.target.dataset.ca || e.target.dataset.car || e.target.dataset.co || e.target.dataset.cop || e.target.dataset.sal || e.target.dataset.salq)) { salvaCampoComputo(e.target); salvaLista(); if (A.ctab && A.ctab !== "computo") { if (e.target.tagName === "SELECT") ridisegna(); else A.sporco = true; } else aggiornaComputoDom(); return; }
    if (e.target.id === "ass-import" && e.target.files[0]) importa(e.target.files[0]);
    if ((e.target.id === "ass-t-foto" || e.target.id === "ass-t-fotog") && e.target.files.length) { aggiungiFotoSopr([...e.target.files]); return; }
    if (e.target.dataset && e.target.dataset.assTimbro !== undefined) { const p = pratica(A.aperta); if (p) { sopr(p).timbro = e.target.checked; salvaLista(); } return; }
    if ((e.target.id === "ass-t-ocr" || e.target.id === "ass-t-ocrf") && e.target.files[0]) { A.ocrDa = null; leggiDocumento(e.target.files[0]); return; }
    if (e.target.classList.contains("ass-tipo")) { const g = e.target.closest(".ass-cli"); if (g) g.className = g.className.replace(/tipo-\w+/, "tipo-" + e.target.value); return; }
    if (e.target.id === "ass-tito") { A.nuovoTito = e.target.value; return; }
    if (e.target.dataset && e.target.dataset.team) { A.nuovoTeam = [...document.querySelectorAll("[data-team]:checked")].map((x) => x.dataset.team); return; }
    if (e.target.id === "ass-cli") { A.tmpImm = leggiCampi("i"); if ($("#ass-note")) A.tmpNote = $("#ass-note").value; if (A.aperta && (A.dati || A.ptab === "dati")) A.selCli = e.target.value; else { A.nuovoCli = e.target.value; A.nuovoTit = ($("#ass-tit") || {}).value || A.nuovoTit; } aggiorna(); }
    if (e.target.dataset && e.target.dataset.ver !== undefined) { const p = pratica(A.aperta), v = (p.verifiche || [])[+e.target.dataset.ver]; if (v) { v.ok = e.target.checked; v.esito = v.ok ? "verificata il " + new Date().toLocaleDateString("it-IT") : undefined; salvaLista(); aggiorna(); } return; }
    if (e.target.id === "ass-fase") { spostaFase(pratica(A.aperta), e.target.value); if (e.target.value === "chiusa") A.filtro = "arch"; aggiorna(); return; }
    if (e.target.dataset && e.target.dataset.comp !== undefined) { const p = pratica(A.aperta); p.compiti[+e.target.dataset.comp].ok = e.target.checked; salvaLista(); aggiorna(); return; }
    if (e.target.id === "ass-prof") { A.profondo = e.target.checked; put("ass_profondo", A.profondo); }
    if (e.target.dataset && e.target.dataset.vimp) { const k = e.target.dataset.vimp, imp = VI(); imp[k] = e.target.type === "checkbox" ? e.target.checked : k === "vel" ? +e.target.value : e.target.value; put("ass_vimp", imp); if (k === "motore" && imp.motore === "auto") put("ass_tts_skip", 0); const sm2 = e.target.closest("details"); aggiorna(); const d2 = document.querySelector(".ass-vimp"); if (d2 && sm2) d2.open = true; }
    if (e.target.id === "ass-voce") { V.on = e.target.checked; put("ass_voce", V.on); if (!V.on) zitto(); aggiorna(); }
    if (e.target.id === "ass-vauto") { put("ass_vauto", e.target.checked); }
    if (e.target.dataset && e.target.dataset.giorno != null) { const O = orariStudio(), g = +e.target.dataset.giorno; O.giorni = e.target.checked ? [...new Set([...O.giorni, g])] : O.giorni.filter((x) => x !== g); put("ass_orari", O); aggiorna(); return; }
    if (e.target.id === "ass-ore") { const O = orariStudio(), L = e.target.value.split(/[,;\s]+/).map((x) => x.replace(".", ":")).filter((x) => /^\d{1,2}:\d{2}$/.test(x)).map((x) => x.padStart(5, "0")); if (L.length) { O.ore = L; put("ass_orari", O); } return; }
    if (e.target.id === "ass-sl-tipo") { A.slotTipo = e.target.value; aggiorna(); return; }
    if (e.target.dataset && (e.target.dataset.slD != null || e.target.dataset.slH != null)) { const k = +(e.target.dataset.slD ?? e.target.dataset.slH); if (A.slot && A.slot[k]) { if (e.target.dataset.slD != null) A.slot[k].d = e.target.value; else A.slot[k].h = e.target.value; } aggiorna(); return; }
    if (e.target.dataset && e.target.dataset.pdfv) { const k = e.target.dataset.pdfv; A.pdfSel = A.pdfSel || []; if (e.target.checked) { if (!A.pdfSel.includes(k)) A.pdfSel.push(k); } else A.pdfSel = A.pdfSel.filter((x) => x !== k); aggiorna(); return; }
    if (e.target.id === "ass-pdfmodo") { A.pdfModo = e.target.value; return; }
    if (e.target.id === "ass-pdflim") { A.pdfLim = e.target.value; return; }
    if (e.target.id === "ass-stlogo" && e.target.files[0]) { const f = e.target.files[0], u = URL.createObjectURL(f), im = new Image(); im.onload = () => { const k = Math.min(1, 600 / im.width, 300 / im.height), c = document.createElement("canvas"); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); A.stileTmp = Object.assign(A.stileTmp || {}, { logo: c.toDataURL("image/png"), logoW: c.width, logoH: c.height }); URL.revokeObjectURL(u); aggiorna(); }; im.src = u; return; }
    if (e.target.dataset && e.target.dataset.st === "firmaAuto") { (A.stileTmp = A.stileTmp || {}).firmaAuto = e.target.checked; const pv = $("#ass-stprev"); if (pv) pv.innerHTML = anteprimaStile(A.stileTmp); return; }
    if (e.target.dataset && e.target.dataset.docst != null && A.aperta) { const M = msgsDi(A.aperta), k = +e.target.dataset.docst, m = M[k]; if (m) { if (e.target.value === "inviato" && m.st !== "inviato") { const pr = controlliInvio(pratica(A.aperta), m); if (pr.length) { A.gate = { i: k, pr }; aggiorna(); return; } } m.st = e.target.value; put("ass_p_" + A.aperta, M); A.gate = null; aggiorna(); } return; }
    if (e.target.dataset && (e.target.dataset.docat || e.target.dataset.dosw) && A.aperta) { const d = (A.docs[A.aperta] || []).find((x) => x.id === (e.target.dataset.docat || e.target.dataset.dosw)); if (d) { if (e.target.dataset.docat) d.cat = e.target.value; else d.sw = e.target.value || undefined; await addDoc(d); caricaDocs(A.aperta); } return; }
    if (e.target.id === "ass-file-sw" && A.aperta) {
      const pid = A.aperta; let tot = (A.docs[pid] || []).filter((d) => d.escluso).reduce((s, d) => s + d.size, 0); const scartati = [];
      for (const f of e.target.files) { if (tot + f.size > 40 * 1048576) { scartati.push(f.name + " (troppo grande)"); continue; } tot += f.size;
        await addDoc({ id: nuovoId(), pid, nome: f.name, mime: f.type || "application/octet-stream", size: f.size, blob: f, creato: Date.now(), escluso: true, cat: "Da software" }); }
      A.errore = scartati.length ? "Non aggiunti: " + scartati.join(", ") + ". Max 40 MB per i file dei software." : ""; caricaDocs(pid); return;
    }
    if (e.target.id === "ass-pzfile" && e.target.files[0] && window.PREZZARIO) {
      A.pzIn = true; A.pzErr = ""; aggiorna();
      try { const r = await window.PREZZARIO.carica(e.target.files[0]); A.pzAvv = null; squadraLog("documenti", `💶 Prezzario Campania ${r.anno} caricato: ${r.n} voci`); }
      catch (er) { A.pzErr = "Non sono riuscito a leggerlo: " + er.message; }
      A.pzIn = false; aggiorna(); return;
    }
    if (e.target.id === "ass-file" && A.aperta) {
      const pid = A.aperta; let tot = (A.docs[pid] || []).filter((d) => !d.escluso).reduce((s, d) => s + d.size, 0); const scartati = [];
      for (const f of e.target.files) {
        // 🧊 v214: i modelli BIM (IFC) si tengono nel Faldone e si aprono in 3D; non vanno all'IA e non contano nei 15 MB
        if (/\.ifc$/i.test(f.name)) { if (f.size > 150 * 1048576) { scartati.push(f.name + " (modello oltre 150 MB)"); continue; } await addDoc({ id: nuovoId(), pid, nome: f.name, mime: "application/x-step", size: f.size, blob: f, creato: Date.now(), escluso: true, cat: "Progetto, disegni e calcoli" }); continue; }
        if (!/pdf|image\//.test(f.type)) { scartati.push(f.name + " (formato)"); continue; }
        if (tot + f.size > 15 * 1048576) { scartati.push(f.name + " (troppo grande)"); continue; }
        tot += f.size;
        await addDoc({ id: nuovoId(), pid, nome: f.name, mime: f.type, size: f.size, blob: f, creato: Date.now() });
      }
      A.errore = scartati.length ? "Non aggiunti: " + scartati.join(", ") + ". Accetto PDF e foto, max 15 MB in tutto." : "";
      caricaDocs(pid);
    }
  });
  document.addEventListener("keydown", (e) => { if (e.target.id === "ass-tit" && e.key === "Enter") { e.preventDefault(); const b = $("[data-ass-crea]"); if (b) b.click(); } });
  document.addEventListener("click", (e) => {
    const t = e.target;
    if (t.closest("[data-ass-acc],[data-ass-prat],[data-ass-rub],[data-ass-calc],[data-ass-inc],[data-ass-age],[data-ass-tutte],[data-ass-fig],[data-ass-cerv]") && !t.closest("[data-ass-uso]")) azzeraSez();
    if (t.closest("[data-ass-bacheca]")) { const b = A.bacheca; azzeraSez(); A.bacheca = b; }
    if (t.closest("[data-ass-prat]")) { A.aperta = null; aggiorna(); window.scrollTo(0, 0); return; }
    if (t.closest("[data-ass-nuovovoce]")) { A.accTesto = ""; detta("ass-acc-in", (x) => nuovoClienteVoce(x)); return; }
    if (t.closest("[data-ass-impara]")) { A.imparare = true; A.acc = false; aggiorna(); window.scrollTo(0, 0); return; }
    const ic = t.closest("[data-ass-impcopia]");
    if (ic) { const x = competenze()[+ic.dataset.assImpcopia]; if (x && navigator.clipboard) navigator.clipboard.writeText(richiestaClaude(x)); ic.textContent = "Copiata ✓ incollala a Claude"; return; }
    const rm = t.closest("[data-ass-imprimetti]"); if (rm) { rimettiImp(+rm.dataset.assImprimetti); aggiorna(); return; }
    const ig = t.closest("[data-ass-impign]");
    if (ig) { const x = competenze()[+ig.dataset.assImpign]; if (x) { archiviaImp(x, "archiviata da te"); if (x.da === "notizie") put("ass_imp_ign", [...get("ass_imp_ign", []), x.id].slice(-300)); else put("ass_imparare", get("ass_imparare", []).map((y) => (y.id === x.id ? Object.assign(y, { fatto: true }) : y))); } aggiorna(); return; }
    if (t.closest("[data-ass-chiudiriu]")) { chiudiRiunione(); return; }
    const dt = t.closest("[data-ass-dt]"); if (dt) { detta(dt.dataset.assDt, () => {}); aggiorna(); return; }
    if (t.closest("[data-ass-lplay]")) { if (L) L.stato === "pausa" ? riprendiLettura() : pausaLettura(); return; }
    if (t.closest("[data-ass-lprev]")) { saltaFrase(-1); return; }
    if (t.closest("[data-ass-lnext]")) { saltaFrase(1); return; }
    if (t.closest("[data-ass-lstop]")) { zitto(); aggiorna(); return; }
    if (t.closest("[data-ass-lavanti]")) { avanti(); return; }
    if (t.closest("[data-ass-lascolta]")) { const pid = A.aperta, M = msgsDi(pid); let k = V.fronte[pid]; while (k != null && k < M.length && !parlaVoce(M[k])) k++; if (k != null && k < M.length) { const da = V.fronte[pid]; ascoltaDa(pid, k); if (V.fronte[pid] == null || V.fronte[pid] > da) aggiorna(); } return; }
    if (t.closest("[data-ass-ltutti]")) { svelaTutto(); aggiorna(); return; }
    if (t.closest("[data-ass-libere]")) { V.libere = !V.libere; put("ass_mani_libere", V.libere); V.libPausa = false; if (!V.libere && V.rec) { V.auto = false; try { V.rec.stop(); } catch (e2) {} } aggiorna(); return; }
    if (t.closest("[data-ass-lvai]")) { const el = document.querySelector("#studio-box .ass-leggo") || document.querySelector(`#studio-box .ass-a[data-mi="${L && L.mi}"]`); if (el) el.scrollIntoView({ block: "center", behavior: "smooth" }); return; }
    const pz = t.closest("[data-ass-pesce]"); if (pz) { A.gate = null; const M = msgsDi(A.aperta), m = M[+pz.dataset.assPesce]; if (m) { const nome = m.mid ? (MOD()[m.mid] || {}).nome : ((AZIONI[m.az] || [])[0] || "documento"); invia("🐟 Revisione a mente fresca", { revisione: { nome, mid: m.mid, i: +pz.dataset.assPesce }, fig: m.fig, extra: `DOCUMENTO DA RIVEDERE:\n${String(m.t).slice(0, 12000)}` }); } return; }
    const rpv = t.closest("[data-ass-riprova]"); if (rpv) { const M = msgsDi(A.aperta), k = +rpv.dataset.assRiprova, m = M[k]; if (m && m.r === "u") { delete m.nr; delete m.nrp; m.tent = 0; m.att = true; put("ass_p_" + A.aperta, M); aggiorna(); invia(m.t, { cliente: !!m.cli, fig: m.a, uD: m.d }); } return; }
    const rg = t.closest("[data-ass-rigen]"); if (rg) { A.gate = null; const M = msgsDi(A.aperta), m = M[+rg.dataset.assRigen]; if (m) { m.imp = undefined; const k0 = +rg.dataset.assRigen; A.vediDoc = null; if (m.mid) invia("", { modulo: m.mid, fig: m.fig, scalOk: true, sostituisci: k0 }); else if (m.sw) invia(m.swc || "", { swDoc: m.sw, fig: m.fig, scalOk: true, sostituisci: k0 }); else if (m.az) invia("", { azione: m.az, fig: m.fig, scalOk: true, sostituisci: k0 }); } return; }
    if (t.closest("[data-ass-zip]")) { zipFaldone(A.aperta); return; }
    if (t.closest("[data-ass-studiaset]")) { studioSettore(FIGURE.find((f) => f.id === t.closest("[data-ass-studiaset]").dataset.assStudiaset), true); return; }
    if (t.closest("[data-ass-studiaora]")) { studiaTutto(true); return; }
    const vno = t.closest("[data-ass-vnorme]"); if (vno) { verificaNormeWeb(pratica(A.aperta), +vno.dataset.assVnorme); return; }
    const nag = t.closest("[data-ass-naggiorna]"); if (nag) { const p = pratica(A.aperta), i = +nag.dataset.assNaggiorna, m = msgsDi(p.id)[i]; if (m) { const NL = normeLocale(normeCitate(compila(m.t, p.id, m.mid))), W = ((m.vn || {}).righe || []).filter((r) => !/vigent|non so/.test(r.st));
        const note = [...W.map((r) => `${r.k}: ${r.st} — ${r.nota}`), ...NL.filter((x) => x.rec || (x.R && x.R.abrogata)).map((x) => `${x.k}: secondo Normattiva ${x.R.abrogata ? `ne è disposta l'abrogazione${x.R.abrogata_da ? " (" + x.R.abrogata_da + ")" : ""}, verifica da quando ha effetto e la norma che la sostituisce; ` : ""}${x.R.ultima ? `ultima modifica il ${x.R.ultima.d} con ${x.R.ultima.atto}${(x.R.ultima.art || []).length ? " (" + x.R.ultima.art.join(", ") + ")" : ""}` : ""}`), ...NL.filter((x) => x.H.length).map((x) => `${x.k}: notizia del ${x.H[0].d} «${x.H[0].tit}»`)].join("\n");
        A.gate = null; A.vediDoc = null; p.notaNorme = note.slice(0, 1500); salvaLista(); const o = { fig: m.fig, scalOk: true, sostituisci: i };
        if (m.mid) invia("", { ...o, modulo: m.mid }); else if (m.sw) invia(m.swc || "", { ...o, swDoc: m.sw }); else if (m.az) invia("", { ...o, azione: m.az });
        else { A.ptab = "chat"; invia(`⚖️ Aggiorna «${titoloDoc(m)}» alle norme vigenti e riscrivilo completo.`, { pid: p.id }); } } return; }
    const opc = t.closest("[data-ass-oppchiedi]"); if (opc) { const [pid, nid] = opc.dataset.assOppchiedi.split("|"), p = pratica(pid), n = (state.news || []).find((x) => x.id === nid); if (p && n) { p.opp = p.opp || {}; p.opp.giorni = {}; p.opp.no = (p.opp.no || []).filter((z) => z !== nid); A.aperta = pid; A.ptab = "chat"; const sal = oppPer; oppPer = () => [{ n, com: [], sc: 9 }]; try { avvisoNovita(pid); } finally { oppPer = sal; } aggiorna(); return; } }
    if (false) { const p = null, n = null; if (p && n) { p.opp = p.opp || {}; p.opp.chiesti = [...(p.opp.chiesti || []), nid].slice(-60); salvaLista(); A.ptab = "chat"; aggiorna();
        invia(`💡 È uscita questa novità: «${n.titolo}» (${n.fonte_nome || "fonte"}, ${String(n.pubblicata || n.visto || "").slice(0, 10)}). Tenendo conto di questa pratica: possiamo usarla adesso? Dimmi se fa spendere meno, guadagnare di più, fare prima o ridurre i rischi, cosa serve, chi deve fare cosa e le scadenze. Se non conviene o non si applica, dimmelo chiaramente.`, { pid }); } return; }
    const opn = t.closest("[data-ass-oppno]"); if (opn) { const [pid, nid] = opn.dataset.assOppno.split("|"), p = pratica(pid); if (p) { p.opp = p.opp || {}; p.opp.no = [...(p.opp.no || []), nid].slice(-100); salvaLista(); aggiorna(); } return; }
    if (t.closest("[data-ass-cerv]")) { A.cervello = true; A.aperta = null; A.tutte = false; aggiorna(); window.scrollTo(0, 0); return; }
    if (t.closest("[data-ass-squadratog]")) { A.squadraTutti = !A.squadraTutti; aggiorna(); return; }
    const csz = t.closest("[data-ass-csez]"); if (csz) { A.cSez = csz.dataset.assCsez; A.cNuova = null; aggiorna(); return; }
    if (t.closest("[data-ass-cnuova]")) { A.cNuova = {}; aggiorna(); return; }
    if (t.closest("[data-ass-cannulla]")) { A.cNuova = null; aggiorna(); return; }
    const cmo = t.closest("[data-ass-cmod]"); if (cmo) { A.cNuova = { id: cmo.dataset.assCmod }; aggiorna(); return; }
    if (t.closest("[data-ass-csalva]")) { const sz2 = ($("#ass-c-sez") || {}).value, tit = (($("#ass-c-tit") || {}).value || "").trim(), tx = (($("#ass-c-t") || {}).value || "").trim(); if (!tit || !tx) return;
      const L = cervello(), v = A.cNuova && A.cNuova.id && L.find((x) => x.id === A.cNuova.id);
      if (v) { archiviaC([v], "modificata da te"); Object.assign(v, { sez: sz2, tit: tit.slice(0, 80), t: tx.slice(0, 600), agg: Date.now(), fig: "", giard: false, fid: 0.9 }); put("ass_cervello", L); } else scriviCervello(sz2, tit, tx, "", null);
      A.cNuova = null; A.cSez = sz2; aggiorna(); return; }
    const cfd = t.closest("[data-ass-cfid]"); if (cfd) { const [id, dir] = cfd.dataset.assCfid.split("|"), L = cervello(), v = L.find((x) => x.id === id); if (v) { v.fid = Math.max(0, Math.min(1, fidDi(v) + (dir === "su" ? 0.2 : -0.3))); if (v.fid < 0.3) { archiviaC([v], "bocciata da te"); put("ass_cervello", L.filter((x) => x !== v)); } else put("ass_cervello", L); } aggiorna(); return; }
    const lfd = t.closest("[data-ass-lfid]"); if (lfd) { const [d, dir] = lfd.dataset.assLfid.split("|"), L = get("ass_lezioni", []), x = L.find((y) => String(y.d) === d); if (x) { x.fid = Math.max(0, Math.min(1, fidDi(x) + (dir === "su" ? 0.2 : -0.3))); put("ass_lezioni", L); promuoviLezioni(); } aggiorna(); return; }
    const cvd = t.closest("[data-ass-cdel]"); if (cvd) { const L = cervello(), v = L.find((x) => x.id === cvd.dataset.assCdel); if (v) { archiviaC([v], "eliminata da te"); put("ass_cervello", L.filter((x) => x !== v)); } aggiorna(); return; }
    const crp = t.closest("[data-ass-crip]"); if (crp) { const R = get("ass_cervello_arch", []), k = +crp.dataset.assCrip, v = R[k]; if (v) { const { arch, perche, ...vv } = v; const L = cervello(); const i = L.findIndex((x) => x.id === vv.id); if (i >= 0) { archiviaC([L[i]], "sostituita dalla versione rimessa"); L[i] = Object.assign(vv, { agg: Date.now() }); } else L.push(Object.assign(vv, { agg: Date.now() })); put("ass_cervello", L); R.splice(k, 1); put("ass_cervello_arch", R); } aggiorna(); return; }
    if (t.closest("[data-ass-giard]")) { giardiniere(true); return; }
    if (t.closest("[data-ass-luogo-agg]")) { const p = pratica(A.aperta); if (p) aggiornaLuogo(p, true); return; }
    if (t.closest("[data-ass-luogo-doc]")) { const p = pratica(A.aperta); if (p) quadroDocx(p); return; }
    if (t.closest("[data-ass-mappa]")) { apriMappa(A.aperta ? pratica(A.aperta) : null); return; }
    const wm = t.closest("[data-ass-wmotore]"); if (wm) { try { localStorage.setItem("dett_motore", wm.value); } catch (e) {} A.whisperPrep = ""; aggiorna(); return; }
    if (t.closest("[data-ass-wprep]")) { const sel = $("#ass-wmod"); if (sel) try { localStorage.setItem("dett_modello", sel.value); } catch (e) {}
      A.whisperPrep = "⏳ Avvio…"; aggiorna();
      Whisper.prepara((st) => { A.whisperPrep = st; const n = document.querySelector(".ass-whisper .ass-nota"); if (n) n.textContent = st; }).then(() => { A.whisperPrep = "✅ Pronto: ora la dettatura funziona anche senza rete"; aggiorna(); }).catch((e) => { A.whisperPrep = "⚠️ " + (e && e.message ? e.message : e); aggiorna(); });
      return; }
    if (t.closest("[data-ass-diz]")) { A.diz = !A.diz; aggiorna(); return; }
    if (t.closest("[data-ass-dizadd]")) { const da = (($("#ass-diz-da") || {}).value || "").trim(), a = (($("#ass-diz-a") || {}).value || "").trim(); if (da && a) { const L = get("ass_dettatura", []).filter((r) => r.da.toLowerCase() !== da.toLowerCase()); L.push({ da: da.slice(0, 60), a: a.slice(0, 60) }); put("ass_dettatura", L.slice(-100)); } aggiorna(); return; }
    const dzd = t.closest("[data-ass-dizdel]"); if (dzd) { const L = get("ass_dettatura", []); L.splice(+dzd.dataset.assDizdel, 1); put("ass_dettatura", L); aggiorna(); return; }
    if (t.closest("[data-ass-sqtrad]")) { const p = pratica(A.aperta); if (p) traduciSquadra(p); return; }
    if (t.closest("[data-ass-sqplay]")) { ascoltaSquadra(); return; }
    const sqi = t.closest("[data-ass-sqinv]"); if (sqi && A.sq && A.sq.tr) { inviaTesto(sqi.dataset.assSqinv, A.sq.tr, {}, "Istruzioni"); if (sqi.dataset.assSqinv === "copia") sqi.textContent = "Copiato ✓"; return; }
    const squ = t.closest("[data-ass-sqult]"); if (squ) { const p = pratica(A.aperta), u = (p.squadra || [])[+squ.dataset.assSqult]; if (u) { A.sq = { pid: p.id, l: u.l, tr: u.tr, it: u.back }; A.sqIn = u.it; A.sqApri = true; aggiorna(); } return; }
    if (t.closest("[data-ass-bacheca]")) { A.bacheca = !A.bacheca; A.agenda = false; A.incassi = false; A.calcoli = false; A.rubrica = false; A.acc = false; A.imparare = false; A.tutte = false; aggiorna(); return; }
    const fsp = t.closest("[data-ass-fase]"); if (fsp) { const [pid, fa] = fsp.dataset.assFase.split("|"); spostaFase(pratica(pid), fa); aggiorna(); return; }
    if (t.closest("[data-ass-puntox]")) { put("ass_punto", lunedi()); A.punto = false; aggiorna(); return; }
    { const cn = t.closest("[data-ass-cal]"); if (cn) { A.calMese = (A.calMese || 0) + Number(cn.dataset.assCal); A.calGiorno = null; aggiorna(); return; } }
    { const cg = t.closest("[data-ass-calg]"); if (cg) { A.calGiorno = A.calGiorno === cg.dataset.assCalg ? null : cg.dataset.assCalg; aggiorna(); return; } }
    if (t.closest("[data-ass-punto]")) { A.punto = !A.punto; aggiorna(); window.scrollTo(0, 0); return; }
    const v2c = t.closest("[data-ass-ver2c]"); if (v2c) { const p = pratica(A.aperta), v = (p.verifiche || [])[+v2c.dataset.assVer2c]; if (v) { (p.compiti = p.compiti || []).push({ cr: Date.now(), fig: v.fig || "", t: ("Verificare: " + v.t).slice(0, 160), q: "", d: "", ok: false }); v.ok = true; v.esito = "diventata compito"; salvaLista(); aggiorna(); } return; }
    const vdl = t.closest("[data-ass-verdel]"); if (vdl) { e.preventDefault(); const p = pratica(A.aperta); p.verifiche.splice(+vdl.dataset.assVerdel, 1); salvaLista(); aggiorna(); return; }
    if (t.closest("[data-ass-frasi]")) { A.frasi = !A.frasi; A.frase = null; A.fraseNuova = false; A.orariP = false; aggiorna(); window.scrollTo(0, 0); return; }
    const frs = t.closest("[data-ass-frase]"); if (frs) { A.frase = frs.dataset.assFrase; aggiorna(); return; }
    if (t.closest("[data-ass-frnuova]")) { A.fraseNuova = true; aggiorna(); return; }
    if (t.closest("[data-ass-frannulla]")) { A.fraseNuova = false; aggiorna(); return; }
    if (t.closest("[data-ass-frsalva]")) { const tt = (($("#ass-fr-t") || {}).value || "").trim(), xx = (($("#ass-fr-x") || {}).value || "").trim(); if (tt && xx) { const L = get("ass_frasi", []); L.push({ t: "⭐ " + tt.slice(0, 50), testo: xx.slice(0, 2000) }); put("ass_frasi", L); A.frase = "u" + (L.length - 1); } A.fraseNuova = false; aggiorna(); return; }
    const frd = t.closest("[data-ass-frdel]"); if (frd) { const L = get("ass_frasi", []); L.splice(+frd.dataset.assFrdel.slice(1), 1); put("ass_frasi", L); A.frase = null; aggiorna(); return; }
    const fri = t.closest("[data-ass-frinvia]"); if (fri) { const pc = pratica(A.aperta), F = frasiTutte().find((x) => x.id === A.frase); inviaTesto(fri.dataset.assFrinvia, (($("#ass-fr-testo") || {}).value || ""), cliente(pc.cliente) || {}, F ? F.t.replace(/^\S+\s/, "") + " – " + pc.titolo : pc.titolo); if (fri.dataset.assFrinvia === "copia") fri.textContent = "Copiato ✓"; return; }
    if (t.closest("[data-ass-orari]")) { A.orariP = !A.orariP; A.slot = null; A.frasi = false; aggiorna(); window.scrollTo(0, 0); return; }
    const sli = t.closest("[data-ass-slinvia]"); if (sli) { const pc = pratica(A.aperta); inviaTesto(sli.dataset.assSlinvia, (($("#ass-sl-testo") || {}).value || ""), cliente(pc.cliente) || {}, "Appuntamento – " + pc.titolo); if (sli.dataset.assSlinvia === "copia") sli.textContent = "Copiato ✓"; return; }
    const slk = t.closest("[data-ass-slok]"); if (slk) { const pc = pratica(A.aperta), s = (A.slot || [])[+slk.dataset.assSlok]; if (pc && s) { const c = { fig: "", t: `${A.slotTipo || "Sopralluogo"} con ${(cliente(pc.cliente) || {}).nome || "il cliente"}`, q: "", d: s.d, h: s.h, app: true, ok: false }; (pc.compiti = pc.compiti || []).push(c); salvaLista(); icsEventi([[c, pc]]); A.orariP = false; A.slot = null; A.ptab = "compiti"; aggiorna(); } return; }
    const ris = t.closest("[data-ass-ris]"); if (ris) { apriRisultato(ris.dataset.assRis); return; }
    const crt = t.closest("[data-ass-crtutti]"); if (crt) { A.cercaTutti = crt.dataset.assCrtutti; aggiorna(); return; }
    if (t.closest("[data-ass-cercax]")) { A.cerca = ""; A.cercaTutti = null; aggiorna(); return; }
    if (t.closest("[data-ass-pdfmix]")) { A.pdfMix = true; A.pdfSel = null; A.pdfFatto = ""; aggiorna(); window.scrollTo(0, 0); return; }
    if (t.closest("[data-ass-pdfchiudi]")) { A.pdfMix = false; aggiorna(); return; }
    if (t.closest("[data-ass-pdfvai]")) { creaPdfPortale(); return; }
    const psu = t.closest("[data-pdfsu],[data-pdfgiu]"); if (psu) { const k = psu.dataset.pdfsu || psu.dataset.pdfgiu, L = A.pdfSel, i2 = L.indexOf(k), j2 = i2 + (psu.dataset.pdfsu ? -1 : 1); if (i2 >= 0 && j2 >= 0 && j2 < L.length) { [L[i2], L[j2]] = [L[j2], L[i2]]; aggiorna(); } return; }
    const cdq = t.closest("[data-ass-codax]"); if (cdq) { A.coda.splice(+cdq.dataset.assCodax, 1); aggiorna(); return; }
    if (t.closest("[data-ass-avvisox]")) { A.avviso = null; aggiorna(); return; }
    if (t.closest("[data-ass-apriavv]")) { const pv = A.avviso && pratica(A.avviso.pid); A.avviso = null; if (pv) { A.aperta = pv.id; A.fig = pv.fig; A.ptab = "doc"; A.vediDoc = null; A.acc = false; A.rubrica = false; A.calcoli = false; caricaDocs(pv.id); } aggiorna(); return; }
    if (t.closest("[data-ass-vers]")) { A.verAperte = !A.verAperte; A.cmpVer = null; aggiorna(); return; }
    const vcm = t.closest("[data-ass-vcmp]"); if (vcm) { A.cmpVer = +vcm.dataset.assVcmp; aggiorna(); return; }
    if (t.closest("[data-ass-vchiudi]")) { A.cmpVer = null; aggiorna(); return; }
    const vrp = t.closest("[data-ass-vripr]"); if (vrp) { const M = msgsDi(A.aperta), m = M[A.vediDoc], j = +vrp.dataset.assVripr; if (m && m.ver && m.ver[j] && confirm("Tornare a questa versione? Quella attuale resta tra le versioni.")) { const v = m.ver[j]; m.ver.push({ t: m.t, d: m.ed || m.d || Date.now(), perche: "prima del ripristino" }); m.ver.splice(j, 1); m.t = v.t; m.ed = Date.now(); m.ver = m.ver.slice(-5); put("ass_p_" + A.aperta, M); A.cmpVer = null; A.verAperte = false; aggiorna(); } return; }
    const occ = t.closest("[data-ass-occhi]"); if (occ) { A.occhiDoc = +occ.dataset.assOcchi; A.occhi = null; aggiorna(); return; }
    if (t.closest("[data-ass-occhino]")) { A.occhiDoc = null; aggiorna(); return; }
    const ovai = t.closest("[data-ass-occhivai]"); if (ovai) { const k = +ovai.dataset.assOcchivai, M = msgsDi(A.aperta), m = M[k], sel = [...document.querySelectorAll("[data-occhio]:checked")].map((x) => x.dataset.occhio); if (!m || !sel.length) return; A.occhiDoc = null; A.vediDoc = null;
      const nome = m.mid ? (MOD()[m.mid] || {}).nome : ((AZIONI[m.az] || [])[0] || titoloDoc(m)); (async () => { for (const id of sel) { const fx = FIGURE.find((x) => x.id === id); await invia(`🐟 Revisione del ${fx.nome}`, { revisione: { nome, mid: m.mid, i: k, punto: fx }, fig: id, extra: `DOCUMENTO DA RIVEDERE:\n${String(m.t).slice(0, 12000)}` }); } })(); return; }
    if (t.closest("[data-ass-timer]")) { const pt2 = pratica(A.aperta); if (pt2) { avviaFerma(pt2); aggiorna(); } return; }
    if (t.closest("[data-ass-confok]")) { const pc2 = pratica(A.aperta); if (pc2) { pc2.confOk = conflitti(pc2).map((x) => x.pid); salvaLista(); aggiorna(); } return; }
    if (t.closest("[data-ass-uso]")) { A.uso = !A.uso; aggiorna(); return; }
    const isv = t.closest("[data-ass-istrsalva]"); if (isv) { const I = istrPers(), id = isv.dataset.assIstrsalva, a = $("#ass-istrp-" + id), b = $("#ass-istrp-_studio"); if (a) I[id] = a.value.trim().slice(0, 1500); if (b) I._studio = b.value.trim().slice(0, 1500); put("ass_istrpers", I); isv.textContent = "Salvate ✓"; return; }
    const gok = t.closest("[data-ass-gateok]"); if (gok) { const M = msgsDi(A.aperta), m = M[+gok.dataset.assGateok]; if (m) { m.st = "inviato"; m.inviatoComunque = Date.now(); put("ass_p_" + A.aperta, M); } A.gate = null; aggiorna(); return; }
    if (t.closest("[data-ass-gateno]")) { A.gate = null; aggiorna(); return; }
    if (t.closest("[data-ass-quale]")) { const v = (($("#ass-quale-in") || {}).value || "").trim(); if (!v) { const i = $("#ass-quale-in"); if (i) i.focus(); return; } invia(v, { azione: "quale" }); return; }
    const dpa = t.closest("[data-ass-decparla]"); if (dpa) { const pd = pratica(A.aperta), d = (pd.decisioni || [])[+dpa.dataset.assDecparla]; if (d) invia(`🗺️ Parliamo della decisione: ${d.t}`, { fig: FIGURE.some((f) => f.id === d.chi) ? d.chi : undefined, extra: `Aiutami a prendere QUESTA decisione: elenca le alternative realistiche con pro, contro, costi e tempi, cosa serve ancora sapere (${d.info || "—"}) e dai un consiglio motivato. Ricorda cosa resta bloccato finché non si decide: ${d.blocca || "—"}.` }); return; }
    const dok = t.closest("[data-ass-decok]"); if (dok) { const k = +dok.dataset.assDecok, pd = pratica(A.aperta), d = (pd.decisioni || [])[k]; if (d) { d.ok = true; d.scelta = (($("#ass-dec-" + k) || {}).value || "").trim().slice(0, 200) || "decisa"; d.perche = (($("#ass-decp-" + k) || {}).value || "").trim().slice(0, 300) || undefined; d.dd = Date.now(); pd.fatti = pd.fatti || []; pd.fatti.push({ t: `Deciso: ${d.t} → ${d.scelta}${d.perche ? " (perché: " + d.perche + ")" : ""}`.slice(0, 300), fig: d.chi, d: Date.now() }); pd.fatti = pd.fatti.slice(-60); salvaLista(); aggiorna(); } return; }
    const scm = t.closest("[data-ass-scalmod]"); if (scm) { A.modScal = +scm.dataset.assScalmod; aggiorna(); const ta = $("#ass-scaltxt"); if (ta) ta.focus(); return; }
    const scn = t.closest("[data-ass-scalno]"); if (scn) { const M = msgsDi(A.aperta), m = M[+scn.dataset.assScalno]; if (m && m.scal) { m.scal.esito = "no"; put("ass_p_" + A.aperta, M); } A.modScal = null; aggiorna(); return; }
    const sco = t.closest("[data-ass-scalok]"); if (sco) { const M = msgsDi(A.aperta), k = +sco.dataset.assScalok, m = M[k]; if (m && m.scal && !A.attesa) { const ta = $("#ass-scaltxt"), sc = (A.modScal === k && ta ? ta.value : m.t).trim(), q = m.scal; m.scal.esito = "ok"; if (A.modScal === k) m.t = sc; put("ass_p_" + A.aperta, M); A.modScal = null;
      const ex = `Segui QUESTA SCALETTA approvata dall'utente: stesse sezioni e stesso ordine, completa i contenuti; dove indica dati mancanti usa segnaposto tra parentesi quadre.\n\nSCALETTA:\n${sc.slice(0, 4000)}`;
      if (q.sw) invia(q.swc || "", { swDoc: q.sw, fig: m.fig, scalOk: true, extra: ex }); else if (q.modulo) invia("", { modulo: q.modulo, fig: m.fig, scalOk: true, extra: ex }); else if (q.azione) invia("", { azione: q.azione, fig: m.fig, scalOk: true, extra: ex }); } return; }
    if (t.closest("[data-ass-scaltog]")) { put("ass_scaletta", !get("ass_scaletta", true)); aggiorna(); return; }
    if (t.closest("[data-ass-stile]")) { A.stileEd = true; A.stileTmp = null; aggiorna(); window.scrollTo(0, 0); return; }
    if (t.closest("[data-ass-stchiudi]")) { A.stileEd = false; A.stileTmp = null; aggiorna(); return; }
    if (t.closest("[data-ass-stnologo]")) { if (A.stileTmp) { delete A.stileTmp.logo; delete A.stileTmp.logoW; delete A.stileTmp.logoH; } aggiorna(); return; }
    if (t.closest("[data-ass-stsalva]")) { put("ass_stile", A.stileTmp || {}); A.stileEd = false; A.stileTmp = null; aggiorna(); return; }
    if (t.closest("[data-ass-stvia]")) { if (confirm("Togliere la carta intestata dai documenti Word?")) { localStorage.removeItem("ass_stile"); A.stileEd = false; A.stileTmp = null; aggiorna(); } return; }
    const adc = t.closest("[data-ass-apridoc]"); if (adc) { A.ptab = "doc"; A.verAperte = false; A.cmpVer = null; A.occhiDoc = null; A.vediDoc = +adc.dataset.assApridoc; A.modDoc = !!adc.dataset.gateMod; A.gate = null; zitto(); aggiorna(); window.scrollTo(0, 0); return; }
    if (t.closest("[data-ass-chiudidoc]")) { A.vediDoc = null; A.modDoc = false; aggiorna(); window.scrollTo(0, 0); return; }
    if (t.closest("[data-ass-moddoc]")) { A.modDoc = true; aggiorna(); return; }
    if (t.closest("[data-ass-annmod]")) { A.modDoc = false; aggiorna(); return; }
    const sdc = t.closest("[data-ass-salvadoc]"); if (sdc) { const M = msgsDi(A.aperta), m = M[+sdc.dataset.assSalvadoc], ta = $("#ass-doctxt"); if (m && ta && ta.value.trim() && ta.value !== m.t) { (m.ver = m.ver || []).push({ t: m.t, d: m.ed || m.d || Date.now(), perche: "prima della modifica a mano" }); m.ver = m.ver.slice(-5); m.t = ta.value; m.ed = Date.now(); put("ass_p_" + A.aperta, M); } A.modDoc = false; aggiorna(); return; }
    const ddc = t.closest("[data-ass-deldoc]"); if (ddc) { const M = msgsDi(A.aperta), k = +ddc.dataset.assDeldoc, m = M[k]; if (m && confirm(`Eliminare l'elaborato «${titoloDoc(m).replace(/^\S+\s/, "")}»?`)) { M[k] = { r: "v", k: "nota", t: "🗑 Elaborato eliminato: " + titoloDoc(m).replace(/^\S+\s/, ""), d: Date.now() }; put("ass_p_" + A.aperta, M); A.vediDoc = null; A.modDoc = false; aggiorna(); } return; }
    const ck = t.closest("[data-ass-chk]"); if (ck) { const pc = pratica(A.aperta), it = checklistDoc(pc).find((c) => c.k === ck.dataset.assChk); if (it) { pc.chk = pc.chk || {}; pc.chk[it.k] = { manca: "ok", ok: "studio", studio: "manca" }[it.st]; salvaLista(); aggiorna(); } return; }
    if (t.closest("[data-ass-chiedidoc]")) { const pc = pratica(A.aperta), man = checklistDoc(pc).filter((c) => c.st === "manca").map((c) => c.t); if (man.length) invia("📨 Messaggio al cliente: documenti che mancano", { extra: `Scrivi un MESSAGGIO BREVE E CORTESE per il cliente (da mandare su WhatsApp o per email), dandogli del lei, con l'elenco puntato dei documenti che ci servono per la pratica e, per ognuno, in una riga dove trovarlo o chi lo rilascia. Chiudi chiedendo di inviarli anche come foto leggibili. Niente altro testo.\n\nDOCUMENTI CHE MANCANO:\n${man.map((x) => "- " + x).join("\n")}` }); return; }
    const vm = t.closest("[data-ass-vaimsg]"); if (vm) { A.ptab = "chat"; aggiorna(); setTimeout(() => { const el = document.querySelector(`.ass-a[data-mi="${vm.dataset.assVaimsg}"]`); if (el) el.scrollIntoView({ block: "start" }); }, 60); return; }
    if (t.closest("[data-ass-swvai]")) { const v = (($("#ass-swsel") || {}).value || "").split("|"), cosa = (($("#ass-swcosa") || {}).value || "").trim(); if (v[1]) invia(cosa, { swDoc: v.slice(1).join("|"), fig: v[0] }); return; }
    if (t.closest("[data-ass-problx]")) { put("ass_problemi", []); aggiorna(); return; }
    if (t.closest("[data-ass-doppio]")) { put("ass_doppio", !get("ass_doppio", true)); aggiorna(); return; }
    if (t.closest("[data-ass-strati]")) { put("ass_strati", !get("ass_strati", true)); aggiorna(); return; }
    if (t.closest("[data-ass-parere]")) { put("ass_parere", !get("ass_parere", true)); aggiorna(); return; }
    if (t.closest("[data-ass-imparagiro]")) { put("ass_impara", !get("ass_impara", true)); aggiorna(); return; }
    if (t.closest("[data-ass-corto]")) { put("ass_corto", get("ass_corto", true) === false); aggiorna(); return; }
    const dcx = t.closest("[data-ass-ctrl]"); if (dcx) { controllaMsg(A.aperta, +dcx.dataset.assCtrl); return; }
    const sm = t.closest("[data-ass-semplice]"); if (sm) { const M = msgsDi(A.aperta), m = M[+sm.dataset.assSemplice]; if (m) invia("🤔 Non ho capito bene: me lo spieghi in modo più semplice?", { extra: `Rispiega la tua risposta qui sotto IN MODO MOLTO SEMPLICE, come a una persona che non è del mestiere: frasi brevi, niente sigle (o spiegale), un esempio concreto della vita di tutti i giorni, e alla fine «In pratica:» con 2-3 cose da fare. Non aggiungere argomenti nuovi.\n\nRISPOSTA DA RISPIEGARE:\n${String(m.t).slice(0, 6000)}`, fig: m.fig }); return; }
    const icp = t.closest("[data-ass-incompiti]"); if (icp) { const M = msgsDi(A.aperta), m = M[+icp.dataset.assIncompiti]; if (m) invia("📋 Trasforma questa risposta in compiti", { compiti: true, extra: `Trasforma la risposta qui sotto in COMPITI concreti per lo studio, in ordine, uno per riga, usando ESATTAMENTE il formato «COMPITO: <id del professionista> | <cosa fare, chiaro e breve> | <quando: es. entro 7 giorni, entro il 15 gennaio, subito>». Indica chi lo fa scegliendo tra i professionisti della squadra. Prima dei compiti scrivi una frase di riepilogo. Niente altro testo.\n\nRISPOSTA:\n${String(m.t).slice(0, 6000)}`, fig: m.fig }); return; }
    if (t.closest("[data-ass-stanza]")) { A.stanzaAperta = !t.closest("details").open; return; }
    const dm = t.closest("[data-ass-damod]"); if (dm) { const mid = dm.dataset.assDamod, mm = MOD()[mid], fg = (FIGURE.find((x) => x.id === A.fig) || FIGURE[0]).id; const p = { id: nuovoId(), fig: fg, team: [], cliente: "", titolo: `${mm.nome} – da compilare`, note: "", stato: "aperta", creata: Date.now(), agg: Date.now(), n: 0, ult: "", imm: {} }; PR.push(p); salvaLista(); A.aperta = p.id; A.ptab = "modelli"; A.modulo = mid; A.bozza = ""; aggiorna(); window.scrollTo(0, 0); return; }
    const vc = t.closest("[data-ass-vcalc]"); if (vc) { window._calcAperto = vc.dataset.assVcalc; azzeraSez(); A.agenda = false; A.incassi = false; A.calcoli = true; A.rubrica = false; A.aperta = null; A.acc = false; aggiorna(); window.scrollTo(0, 0); return; }
    const pc = t.closest("[data-ass-pcalc]"); if (pc) { window._calcAperto = pc.dataset.assPcalc; if (A.aperta) { A.ptab = "modelli"; A.modulo = null; A.calcFocus = true; aggiorna(); setTimeout(() => { const d = $("#ass-calcdet"); if (d) d.scrollIntoView({ block: "start", behavior: "smooth" }); A.calcFocus = false; }, 60); } else { A.calcoli = true; A.rubrica = false; A.acc = false; aggiorna(); window.scrollTo(0, 0); } return; }
    const iv = t.closest("[data-ass-intervista]"); if (iv) { intervistaModello(A.aperta, iv.dataset.assIntervista); return; }
    if (t.closest("[data-ass-ril]")) { calcolaRilievo(); return; }
    if (t.closest("[data-ass-rilcanc]")) { const p = pratica(A.aperta); if (p && p.imm) { delete p.imm.rilievo; p.fatti = (p.fatti || []).filter((f) => !f.ril); salvaLista(); } A.campi["ass-t-ril"] = ""; aggiorna(); return; }
    if (t.closest("[data-ass-rilw]")) { const p = pratica(A.aperta), R = p && (p.imm || {}).rilievo; if (R) consegnaDocx(p.id, "Rilievo " + (p.titolo || ""), [...intestaDocx(p, "Rilievo dell'unità immobiliare"), { h: "Vani rilevati" }, { tab: [["Vano", "Misure (m)", "Superficie (m²)", "Altezza (m)", "Volume (m³)", "Tipo"], ...righeRilievo(R)] }, { h: "Riepilogo" }, { tab: totRilievo(R), testa: false }, { p: "Misure nette rilevate in sopralluogo. Superficie commerciale indicativa secondo il DPR 138/1998, allegato C.", i: true, size: 9 }]); return; }
    if (t.closest("[data-ass-soprai]")) { verbaleInBella(); return; }
    if (t.closest("[data-ass-soprdoc]")) { verbaleSopralluogo(); return; }
    const fd = t.closest("[data-ass-fotodel]"); if (fd) { const p = pratica(A.aperta); if (p) { const ff = sopr(p).foto.find((f) => f.id === fd.dataset.assFotodel); sopr(p).foto = sopr(p).foto.filter((f) => f.id !== fd.dataset.assFotodel); salvaLista(); delDoc(fd.dataset.assFotodel).then(() => ff && ff.orig ? delDoc(ff.orig) : 0).then(() => caricaDocs(p.id)); } return; }
    const sgm = t.closest("[data-ass-segna]"); if (sgm) { apriSegna(sgm.dataset.assSegna); return; }
    if (t.closest("[data-ass-schizzo]") && window.ATTREZZI_S) { window.ATTREZZI_S.nuovoSchizzo(); return; }
    const dft = t.closest("[data-ass-difetti]"); if (dft) { difettiFoto(dft.dataset.assDifetti); return; }
    const sch = t.closest("[data-ass-schema]"); if (sch) { schemaNelFaldone(sch.dataset.assSchema === "1").then(() => { sch.textContent = sch.dataset.assSchema === "1" ? "Scaricata ✓" : "Nel Faldone ✓"; }); return; }
    const dco = t.closest("[data-ass-dococr]"); if (dco) { const d = (A.docs[A.aperta] || []).find((x) => x.id === dco.dataset.assDococr); if (d) { A.ptab = "attrezzi"; A.ocrDa = d.id; leggiDocumento(d.blob); setTimeout(() => { const el = $("#ass-ocr-stato"); if (el) el.scrollIntoView({ block: "center" }); }, 100); } return; }
    const fbt = t.closest("[data-ass-firma]"); if (fbt) { apriFirma(fbt.dataset.assFirma); return; }
    if (t.closest("[data-ass-ocrok]")) { salvaOCR(); return; }
    if (t.closest("[data-ass-ocrno]")) { A.ocr = null; A.ocrDa = null; A.ocrProva = {}; aggiorna(); return; }
    const opv = t.closest("[data-ass-ocrprova]"); if (opv && window.ATTREZZI_S && window.ATTREZZI_S.mostraProva) { const [k, ...v] = opv.dataset.assOcrprova.split("|"); window.ATTREZZI_S.mostraProva(k, v.join("|")); return; }
    const cm = t.closest("[data-ass-compila]"); if (cm) { if (A.modStato && /^⏳/.test(A.modStato.t)) return; compilaModulo(A.aperta, cm.dataset.assCompila); return; }
    const dg = t.closest("[data-ass-docget]"); if (dg) { const d = (A.docs[A.aperta] || []).find((x) => x.id === dg.dataset.assDocget); if (d) { const a = document.createElement("a"); a.href = URL.createObjectURL(d.blob); a.download = d.nome; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); } return; }
    const icl = t.closest("[data-ass-icscli]"); if (icl) { const L = scadenzeCliente(icl.dataset.assIcscli); if (L.length) icsEventi(L.map((x) => [x.c, x.p])); return; }
    const ics = t.closest("[data-ass-ics]");
    if (ics) { const p = pratica(ics.dataset.pid || A.aperta), c = p && (p.compiti || [])[+ics.dataset.assIcs]; if (c) icsCompito(c, p); return; }
    const rdoc = t.closest("[data-ass-richdoc]");
    if (rdoc) { const p = pratica(A.aperta); if (!p) return; const msg = messaggioDocumenti(p); if (!msg) { A.errore = "Non ci sono ancora documenti in preparazione: inizia un modello o un colloquio."; aggiorna(); return; } const cl = cliente(p.cliente) || {}, tel = String(cl.tel || "").replace(/\D/g, ""), num = tel ? (tel.startsWith("39") ? tel : "39" + tel) : "";
      if (rdoc.dataset.assRichdoc === "mail") location.href = `mailto:${cl.email || ""}?subject=${encodeURIComponent("Documenti per la pratica")}&body=${encodeURIComponent(msg)}`; else window.open(`https://wa.me/${num}?text=${encodeURIComponent(msg)}`, "_blank"); return; }
    if (t.closest("[data-ass-prev]")) { const p = pratica(A.aperta); if (!p) return; invia("Preparami il preventivo e la lettera d'incarico per questa pratica", { azione: "preventivo", extra: `Prestazioni da quotare: ${docInCorso(p).map((d) => d.nome).join(", ") || "quelle emerse nella conversazione"}. Fatti noti: ${(p.fatti || []).map((x) => x.t).join("; ")}` }); return; }
    if (t.closest("[data-ass-backup]")) { window.esportaStudio(); return; }
    if (t.closest("[data-ass-locprova]")) { A.locProva = "⏳ La prima volta il telefono prepara il modello (fino a un minuto)…"; aggiorna(); const t0 = Date.now(); Locale.genera("In due frasi: cosa serve per rifare un bagno in un appartamento a Caserta?", "Sei un geometra in uno studio tecnico.").then((x) => { A.locProva = `✅ Risponde in ${((Date.now() - t0) / 1000).toFixed(0)} s: «${String(x).slice(0, 300)}»`; aggiorna(); }).catch((e) => { A.locProva = "❌ " + (e.message || e); aggiorna(); }); return; }
    if (t.closest("[data-ass-gestore]")) { if (window.GestoreIA) window.GestoreIA.apri(); return; }
    const stf = t.closest("[data-ass-staff]"); if (stf) { Locale.staffetta.imposta(stf.checked); aggiorna(); return; }
    const lu = t.closest("[data-ass-locusa]"); if (lu) { const id = lu.dataset.assLocusa; Locale.scegli(id).then(() => { localStorage.setItem("loc_grande", "1"); A["locm_" + id] = "⏳ Preparo il modello…"; aggiorna(); return Locale.prepara("grande", (st) => { A["locm_" + id] = st; }); }).then(() => { A["locm_" + id] = "✅ Pronto, anche senza rete"; A.locMemChiesta = false; aggiorna(); }).catch((e) => { A["locm_" + id] = "⚠️ " + (e.message || e); aggiorna(); }); const tt = setInterval(() => { aggiorna(); if (!/Scarico|Avvio|Preparo/.test(A["locm_" + id] || "")) clearInterval(tt); }, 2000); aggiorna(); return; }
    const lv = t.closest("[data-ass-locvel]"); if (lv) { const id = lv.dataset.assLocvel; A["locm_" + id] = "⏳ Preparo (la prima volta scarica il modello)…"; aggiorna(); localStorage.setItem("loc_grande", "1"); const tt = setInterval(() => aggiorna(), 2000); Locale.provaVelocita(id, (st) => { A["locm_" + id] = st; }).then((r) => { A["locm_" + id] = `✅ Fatto: «${r.testo.slice(0, 160)}…»`; A.locMemChiesta = false; }).catch((e) => { A["locm_" + id] = "⚠️ " + (/memory|OOM|Device|lost/i.test(e.message || "") ? "il telefono non ha abbastanza memoria grafica per questo modello: scegline uno più piccolo" : e.message || e); }).finally(() => { clearInterval(tt); aggiorna(); }); return; }
    const lx = t.closest("[data-ass-locvia]"); if (lx) { const id = lx.dataset.assLocvia; Locale.elimina(id).then(() => { A["locm_" + id] = "🗑️ Tolto dal telefono"; A.locMemChiesta = false; aggiorna(); }).catch((e) => { A["locm_" + id] = "⚠️ " + (e.message || e); aggiorna(); }); return; }
    if (t.closest("[data-ass-loctieni]")) { Locale.tieni().then((ok) => { A.locMemChiesta = false; if (!ok) A.errore = "Il browser non ha concesso la protezione: succede se l'app non è installata sulla schermata Home o se la usi poco. Riprova dopo averla installata."; aggiorna(); }); return; }
    const lp = t.closest("[data-ass-locprep]"); if (lp) { const k = lp.dataset.assLocprep; A["loc_" + k] = "⏳ Avvio…"; aggiorna(); Locale.prepara(k, (st) => { A["loc_" + k] = st; }).then(() => aggiorna()).catch(() => aggiorna()); const tt = setInterval(() => { aggiorna(); if (!/Scarico|Avvio/.test(A["loc_" + k] || "")) clearInterval(tt); }, 2000); return; }
    if (t.closest("[data-ass-avvisi]")) { A.avvisi = !A.avvisi; aggiorna(); return; }
    const ctp = t.closest("[data-ass-copiatp]"); if (ctp) { try { navigator.clipboard.writeText(ctp.dataset.assCopiatp); ctp.textContent = "✓ Copiato"; } catch (e) {} return; }
    if (t.closest("[data-ass-riservato]")) { put("ass_riservato", t.closest("[data-ass-riservato]").checked); if (window.Motore) Motore.cambiata(); if (window.Registro) Registro.annota("riservata", "Modalità riservata " + (t.closest("[data-ass-riservato]").checked ? "accesa" : "spenta")); return; }
    if (t.closest("[data-ass-avvchat]")) { put("ass_avvisi", t.closest("[data-ass-avvchat]").checked ? "si" : "no"); return; }
    const nvs = t.closest("[data-ass-normevisto]"); if (nvs) { const [pid, i, k] = nvs.dataset.assNormevisto.split("|"), M = msgsDi(pid), m = M[+i]; if (m) { m.normeViste = [...(m.normeViste || []), k]; put("ass_p_" + pid, M); } aggiorna(); return; }
    if (t.closest("[data-ass-caffeok]")) { put("ass_caffe_letto", new Date().toISOString().slice(0, 10)); aggiorna(); return; }
    if (t.closest("[data-ass-girostop]")) { const p = pratica(A.aperta); if (p) { delete p.giro; msgsDi(p.id).forEach((m) => { if (m.req && m.req.stato === "attesa" && m.req.auto) m.req.stato = "no"; }); put("ass_p_" + p.id, msgsDi(p.id)); salvaLista(); aggiorna(); } return; }
    if (t.closest("[data-ass-ufftog]")) { put("ass_ufficio", get("ass_ufficio", "si") === "si" ? "no" : "si"); aggiorna(); return; }
    if (t.closest("[data-ass-ingtog]")) { put("ass_ingresso", ingressoAuto() ? "chiedi" : "auto"); aggiorna(); return; }
    const rq = t.closest("[data-ass-req]");
    if (rq) { if (A.aperta) rispondiIngresso(A.aperta, +rq.dataset.assReq, rq.dataset.scelta); return; }
    if (t.closest("[data-ass-salta]")) { if (A.aperta) rispostaColloquio(A.aperta, "salta"); return; }
    if (t.closest("[data-ass-bastadom]")) { if (A.aperta) rispostaColloquio(A.aperta, "basta domande"); return; }
    if (t.closest("[data-ass-colloquio]")) { const p = pratica(A.aperta); if (!p || A.attesa) return; if (p.coll) { p.coll.fatti = []; p.coll.colleghi = []; } apriColloquio(p.id, A.fig || p.fig, sintesiCaso(p.id) || p.titolo).then((ok) => { if (!ok) { A.errore = A.errore || "Non sono riuscito ad avviare il colloquio: riprova tra poco."; aggiorna(); } }); return; }
    const npc = t.closest("[data-ass-npcli]");
    if (npc) { const cl = cliente(npc.dataset.assNpcli); if (!cl) return; const p = { id: nuovoId(), fig: A.fig || "geometra", team: [], cliente: cl.id, titolo: `${cl.nome} – nuova pratica`, titNuova: true, note: "", stato: "aperta", creata: Date.now(), agg: Date.now(), n: 0, ult: "", imm: {} }; PR.push(p); salvaLista(); A.rubrica = false; A.cliEdit = null; A.acc = false; A.aperta = p.id; A.ptab = "chat"; aggiorna(); window.scrollTo(0, 0); const i = $("#ass-in"); if (i) { i.placeholder = "Cosa deve fare il cliente? (la pratica verrà assegnata al professionista giusto)"; i.focus(); } return; }
    if (t.closest("[data-ass-acc]")) { A.imparare = false; A.acc = true; A.aperta = null; A.rubrica = false; A.calcoli = false; A.incassi = false; A.agenda = false; aggiorna(); window.scrollTo(0, 0); return; }
    if (t.closest("[data-ass-fig],[data-ass-rub],[data-ass-calc],[data-ass-inc],[data-ass-age],[data-ass-tutte],[data-ass-vaip]")) { A.acc = false; A.imparare = false; }
    if (t.closest("[data-ass-entra]")) {
      const testo = (($("#ass-acc-in") || {}).value || "").trim(); if (!testo) { const i = $("#ass-acc-in"); if (i) i.focus(); return; }
      accogli(testo); return;
    }
    const fg = t.closest("[data-ass-fig]");
    if (t.closest("[data-ass-age]")) { A.agenda = true; A.incassi = false; A.calcoli = false; A.rubrica = false; A.aperta = null; aggiorna(); window.scrollTo(0, 0); return; }
    if (t.closest("[data-ass-inc]")) { A.agenda = false; A.incassi = true; A.calcoli = false; A.rubrica = false; A.aperta = null; aggiorna(); window.scrollTo(0, 0); return; }
    if (t.closest("[data-ass-calc]")) { A.agenda = false; A.incassi = false; A.calcoli = true; A.rubrica = false; A.aperta = null; aggiorna(); window.scrollTo(0, 0); return; }
    if (t.closest("[data-ass-tutte]")) { A.calcoli = false; A.incassi = false; A.agenda = false; A.tutte = true; A.rubrica = false; A.aperta = null; put("ass_tutte", true); aggiorna(); return; }
    if (fg) { A.calcoli = false; A.incassi = false; A.agenda = false; A.tutte = false; put("ass_tutte", false); A.rubrica = false; A.fig = fg.dataset.assFig; put(K.fig, A.fig); A.errore = ""; A.aperta = null; A.nuova = false; A.dati = false; aggiorna(); return; }
    if (t.closest("[data-ass-corso]")) { A.nuovoCorso = true; A.nuova = false; aggiorna(); const i = $("#ass-corso-arg"); if (i) i.focus(); return; }
    if (t.closest("[data-ass-corso-no]")) { A.nuovoCorso = false; aggiorna(); return; }
    if (t.closest("[data-ass-corso-via]")) {
      const arg = (($("#ass-corso-arg") || {}).value || "").trim(); if (!arg) { const i = $("#ass-corso-arg"); if (i) i.focus(); return; }
      const fg2 = ($("#ass-corso-fig") || {}).value || A.fig;
      const p = { id: nuovoId(), fig: fg2, team: [], titolo: ("🎓 " + arg).slice(0, 80), corso: { arg: arg.slice(0, 120), tappe: [] }, imm: {}, note: "", stato: "aperta", creata: Date.now(), agg: Date.now(), n: 0, ult: "" };
      PR.push(p); salvaLista(); A.nuovoCorso = false; A.homeFig = A.fig; A.fig = fg2; A.ptab = "chat"; A.aperta = p.id; A.bozza = ""; A.errore = ""; A.filtro = "aperta"; aggiorna(); window.scrollTo(0, 0);
      invia(`🎓 Voglio studiare: ${arg}`, { fig: fg2 }); return;
    }
    const sc = t.closest("[data-ass-sicuro]"); if (sc) { const i = $("#ass-in"); if (i) { const v = i.value.replace(/\s*— Sicurezza:.*$/s, "").trim(); i.value = `${v}${v ? " " : ""}— Sicurezza: ${sc.dataset.assSicuro}. Perché: `; A.bozza = i.value; i.dispatchEvent(new Event("input", { bubbles: true })); i.focus(); i.setSelectionRange(i.value.length, i.value.length); } return; }
    if (t.closest("[data-ass-ripassa]")) { const pc = pratica(A.aperta); if (pc && pc.corso) { const NN = novitaCorso(pc); pc.corso.visto = Date.now(); salvaLista(); invia("🔁 Cosa cambia con le novità?", { extra: `Sono uscite queste NOVITÀ sull'argomento che ho studiato: ${NN.map((n) => "«" + n.titolo + "»" + (n.fonte ? " (" + n.fonte + ")" : "")).join("; ")}. Dimmi in breve se cambiano qualcosa di quello che ho imparato (elencato sopra): per ogni cosa «resta valido» oppure «⚠️ cambia così…». Se una cosa cambia, riscrivila con una nuova riga APPRESO e fammi una domanda di verifica.` }); } return; }
    if (t.closest("[data-ass-nuovap]")) { A.nuova = true; A.nuovoTit = ""; aggiorna(); const i = $("#ass-tit"); if (i) i.focus(); return; }
    { const mp = t.closest("[data-ass-modp]"); if (mp) { const m = MODELLI_PRATICA.find((x) => x.id === mp.dataset.assModp), i0 = $("#ass-tit"); if (i0) A.nuovoTit = i0.value;
      if (A.nuovoModello === m.id) { A.nuovoModello = null; } else { A.nuovoModello = m.id; A.nuovoTito = m.fig; A.nuovoTeam = m.team.slice(); const cl = cliente(A.nuovoCli); if (!String(A.nuovoTit || "").trim()) A.nuovoTit = `${cl ? cl.nome + " – " : ""}${m.tit}`; }
      aggiorna(); return; } }
    if (t.closest("[data-ass-annn]")) { A.nuova = false; A.nuovoModello = null; A.nuovoCli = ""; A.tmpImm = undefined; aggiorna(); return; }
    if (t.closest("[data-ass-crea]")) {
      const tit = (($("#ass-tit") || {}).value || "").trim() || `Pratica del ${dataB(Date.now())}`;
      let cid = A.nuovoCli || "";
      if (cid === "nuovo") { const c = leggiCampi("c"); if (c.nome) { c.id = nuovoId(); CL.push(c); salvaClienti(); cid = c.id; } else cid = ""; }
      const tito = ($("#ass-tito") || {}).value || A.fig, team = [...document.querySelectorAll("[data-team]:checked")].map((x) => x.dataset.team).filter((x) => x !== tito);
      A.homeFig = A.fig; A.fig = tito; A.nuovoTito = undefined; A.nuovoTeam = undefined;
      const p = { id: nuovoId(), fig: tito, team, titolo: tit.slice(0, 80), cliente: cid || undefined, imm: leggiCampi("i"), note: "", stato: "aperta", creata: Date.now(), agg: Date.now(), n: 0, ult: "" };
      applicaModello(p, MODELLI_PRATICA.find((x) => x.id === A.nuovoModello)); A.nuovoModello = null;
      A.nuovoCli = ""; A.tmpImm = undefined;
      PR.push(p); salvaLista(); A.nuova = false; A.ptab = "chat"; A.aperta = p.id; A.bozza = ""; A.errore = ""; A.filtro = "aperta"; aggiorna(); window.scrollTo(0, 0); return;
    }
    const fi = t.closest("[data-ass-filt]");
    if (fi) { A.filtro = fi.dataset.assFilt; aggiorna(); return; }
    const ap = t.closest("[data-ass-apri]");
    if (ap) { const pa = pratica(ap.dataset.assApri); if (pa && pa.nuoviAvvisi) { pa.nuoviAvvisi = 0; salvaLista(); } A.ptab = "chat"; A.homeFig = A.fig; A.aperta = ap.dataset.assApri; A.fig = (pratica(A.aperta) || {}).fig || A.fig; A.chiama = false; A.bozza = ""; A.errore = ""; A.dati = false; A.scorri = true; aggiorna(); return; }
    if (t.closest("[data-ass-studio]")) { if (A.homeFig) A.fig = A.homeFig; A.aperta = null; A.modulo = null; A.errore = ""; A.dati = false; aggiorna(); window.scrollTo(0, 0); return; }
    if (t.closest("[data-ass-rin]")) { const p = pratica(A.aperta); const n = p && prompt("Nuovo nome della pratica", p.titolo); if (n && n.trim()) { p.titolo = n.trim().slice(0, 80); p.titMan = true; salvaLista(); aggiorna(); } return; }
    const tia = t.closest("[data-ass-titia]"); if (tia) { const p = pratica(A.aperta); if (!p) return; tia.disabled = true; tia.textContent = "🏷️ Scrivo il titolo…"; titolaPratica(p.id, true).then((ok) => { if (!ok) { A.errore = "Non sono riuscito a scrivere il titolo: riprova tra poco."; aggiorna(); } }); return; }
    const tit = t.closest("[data-ass-titoli]"); if (tit) { const L = PR.filter((p) => p.stato === "aperta" && !p.corso && !p.titMan && !p.titAuto); if (!L.length) { tit.textContent = "🏷️ Titoli già sistemati"; return; } if (!confirm(`Riscrivo come titoli da progetto i nomi di ${L.length} pratiche in corso? Quelli che rinomini a mano da adesso in poi non verranno più toccati.`)) return; tit.disabled = true; (async () => { let i = 0; for (const p of L) { tit.textContent = `🏷️ ${++i}/${L.length}…`; await titolaPratica(p.id); } aggiorna(); })(); return; }
    if (t.closest("[data-ass-vtcerca]")) { A.vtErr = ""; const pid = A.aperta; vantaggi(pid, true).then((ok) => { const q = pratica(pid); if (ok && q && q.vant) (q.vant.voci || []).forEach((v) => (v.nuovo = false)); salvaLista(); aggiorna(); }); return; }
    const vtc = t.closest("[data-ass-vtchat]"); if (vtc) { const p = pratica(A.aperta), v = p && ((p.vant || {}).voci || [])[+vtc.dataset.assVtchat]; if (v) { v.nuovo = false; salvaLista(); A.ptab = "chat"; invia(`💰 Approfondiamo questo vantaggio per la pratica: «${v.tit}»${v.quanto ? " (" + v.quanto + ")" : ""}. ${v.perche} Dimmi se vale davvero per questo cliente, quanto si risparmia o si guadagna in concreto, requisiti, documenti, a chi va chiesto, scadenze e passi da fare. Verifica sul web la fonte ufficiale${v.link ? " (" + v.link + ")" : ""}.`, { pid: p.id, web: true, queryWeb: v.tit + " requisiti scadenza " + new Date().getFullYear() }); } return; }
    const vtn = t.closest("[data-ass-vtno]"); if (vtn) { const p = pratica(A.aperta), vt = p && p.vant, v = vt && (vt.voci || [])[+vtn.dataset.assVtno]; if (v) { vt.no = [...(vt.no || []), v.tit].slice(-40); vt.voci.splice(+vtn.dataset.assVtno, 1); salvaLista(); aggiorna(); } return; }
    const ptb = t.closest("[data-ptab]");
    if (ptb) { A.ptab = ptb.dataset.ptab; A.vediDoc = null; A.gate = null; A.pdfMix = false; A.occhiDoc = null; A.verAperte = false; A.cmpVer = null; A.modDoc = false; A.stileEd = false; A.errore = ""; A.selCli = undefined; A.tmpImm = undefined; A.tmpNote = undefined; aggiorna(); return; }
    if (t.closest("[data-ass-dati]")) { A.ptab = "dati"; A.dati = !A.dati; A.selCli = undefined; A.tmpImm = undefined; A.tmpNote = undefined; aggiorna(); return; }
    if (t.closest("[data-ass-salvadati]")) {
      const p = pratica(A.aperta);
      if (p) {
        let sel = A.selCli !== undefined ? A.selCli : p.cliente || "";
        const c = leggiCampi("c");
        if (sel === "nuovo") { if (c.nome) { c.id = nuovoId(); CL.push(c); sel = c.id; } else sel = ""; }
        else if (sel && cliente(sel) && document.querySelector('[data-campo^="c."]')) { const vec = cliente(sel); for (const [k] of C_CAMPI) { if (c[k]) vec[k] = c[k]; else delete vec[k]; } vec.tipo = c.tipo || "privato"; if (!vec.nome) vec.nome = "Cliente senza nome"; }
        salvaClienti();
        p.cliente = sel || undefined; p.imm = leggiCampi("i"); p.note = (($("#ass-note") || {}).value || "").trim().slice(0, 2000); salvaLista();
      }
      A.dati = false; A.ptab = "chat"; A.selCli = undefined; A.tmpImm = undefined; A.tmpNote = undefined; aggiorna(); return;
    }
    if (t.closest("[data-ass-tec]")) { A.tec = !A.tec; aggiorna(); return; }
    if (t.closest("[data-ass-salvatec]")) { put("ass_tecnico", leggiCampi("t")); A.tec = false; aggiorna(); return; }
    if (t.closest("[data-ass-arch]")) { const p = pratica(A.aperta); if (p) { p.stato = p.stato === "aperta" ? "archiviata" : "aperta"; salvaLista(); A.filtro = p.stato === "aperta" ? "aperta" : "arch"; A.aperta = null; aggiorna(); } return; }
    if (t.closest("[data-ass-del]")) { const p = pratica(A.aperta); if (p && confirm(`Spostare nel cestino la pratica "${p.titolo}" con la conversazione e i documenti? Resta recuperabile per 30 giorni (Altro → Cestino).`)) { if (p.cli && p.cli.tok) h24Chiama("cliente", { tok: p.cli.tok, via: true }).catch((e) => problema("Link della pagina del cliente", e)); if (window.Cestino) window.Cestino.metti(p, localStorage.getItem("ass_p_" + p.id)); else delDocsPratica(p.id).catch(() => {}); PR = PR.filter((x) => x.id !== p.id); salvaLista(); localStorage.removeItem("ass_p_" + p.id); delete A.cache[p.id]; A.aperta = null; aggiorna(); } return; }
    if (t.closest("[data-ass-export]")) { esporta(); return; }
    if (t.closest("[data-ass-rub]")) { A.calcoli = false; A.incassi = false; A.agenda = false; A.rubrica = true; A.cliEdit = null; aggiorna(); window.scrollTo(0, 0); return; }
    if (t.closest("[data-ass-rubl]")) { A.cliEdit = null; aggiorna(); return; }
    if (t.closest("[data-ass-clinuovo]")) { A.cliEdit = "nuovo"; aggiorna(); return; }
    const ce = t.closest("[data-ass-cli]");
    if (ce) { A.cliEdit = ce.dataset.assCli; aggiorna(); window.scrollTo(0, 0); return; }
    if (t.closest("[data-ass-clisalva]")) {
      const c = leggiCampi("c");
      if (!c.nome) { alert("Scrivi almeno il nome o la ragione sociale."); return; }
      if (A.cliEdit === "nuovo") { c.id = nuovoId(); CL.push(c); A.cliEdit = c.id; }
      else { const v = cliente(A.cliEdit); if (v) { const vecchio = v.nome; for (const k of Object.keys(v)) if (k !== "id") delete v[k]; Object.assign(v, c); if (vecchio && vecchio !== c.nome) { PR.forEach((p) => { if (p.cliente === v.id && p.titolo.startsWith(vecchio)) p.titolo = c.nome + p.titolo.slice(vecchio.length).replace(/^\s*[–-]?\s*fare\b/i, " –"); }); salvaLista(); } } }
      salvaClienti(); aggiorna(); const sb = $("[data-ass-clisalva]"); if (sb) { sb.textContent = "Salvato ✓"; setTimeout(() => { const b2 = $("[data-ass-clisalva]"); if (b2) b2.textContent = "Salva"; }, 1800); } return;
    }
    if (t.closest("[data-ass-clidel]")) { const c = cliente(A.cliEdit); if (c && confirm(`Eliminare ${c.nome} dalla rubrica? Le pratiche restano, senza committente.`)) { CL = CL.filter((x) => x.id !== c.id); PR.forEach((p) => { if (p.cliente === c.id) delete p.cliente; }); salvaClienti(); salvaLista(); A.cliEdit = null; aggiorna(); } return; }
    const vp = t.closest("[data-ass-vaip]");
    if (vp) { const p = pratica(vp.dataset.assVaip); if (p) { A.agenda = false; A.incassi = false; A.bacheca = false; A.punto = false; A.ptab = "chat"; A.rubrica = false; A.fig = p.fig; put(K.fig, A.fig); A.aperta = p.id; A.scorri = true; aggiorna(); window.scrollTo(0, 0); } return; }
    const mb = t.closest("[data-ass-mod]");
    if (mb) { if (A.aperta) A.ptab = "modelli"; A.ctab = "computo"; A.modulo = mb.dataset.assMod; A.secAperta = 0; A.errore = ""; aggiorna(); window.scrollTo(0, 0); return; }
    if (t.closest("[data-ass-modx]")) { salvaLista(); A.modulo = null; A.errore = ""; aggiorna(); window.scrollTo(0, 0); return; }
    const gen = t.closest("[data-ass-genera]");
    if (gen) { salvaLista(); invia("", { modulo: gen.dataset.assGenera }); return; }
    const ta = t.closest("[data-mtadd]");
    if (ta) { const p = pratica(A.aperta), m = MOD()[A.modulo], fk = ta.dataset.mtadd, ff = campiMod(m).find((x) => x.k === fk), d = datiMod(p, A.modulo); (d[fk] = d[fk] || valore(p, ff, {}).slice()).push({}); A.secAperta = +ta.closest("[data-msez]").dataset.msez; salvaLista(); aggiorna(); return; }
    const tdl = t.closest("[data-mtdel]");
    if (tdl) { const [fk, i] = tdl.dataset.mtdel.split(":"); const d = datiMod(pratica(A.aperta), A.modulo); (d[fk] || []).splice(+i, 1); A.secAperta = +tdl.closest("[data-msez]").dataset.msez; salvaLista(); aggiorna(); return; }
    if (t.closest("[data-cadd]")) { datiComputo(pratica(A.aperta)).voci.push({ um: "m²" }); salvaLista(); aggiorna(); const v = document.querySelectorAll(".ass-voce"); if (v.length) v[v.length - 1].scrollIntoView({ block: "center" }); return; }
    const pzc = t.closest("[data-ass-pzcerca]");
    if (pzc) { const p = pratica(A.aperta), i = +pzc.dataset.assPzcerca, v = p && datiComputo(p).voci[i]; if (!v) return;
      if (!(window.PREZZARIO && window.PREZZARIO.stato())) { A.pzErr = "Prima carica il prezzario della Regione (in fondo al computo)."; aggiorna(); return; }
      A.pzRis = A.pzRis && A.pzRis.i === i ? null : { i, L: window.PREZZARIO.cerca(v.descr || "", 5) }; aggiorna(); return; }
    const pzu = t.closest("[data-ass-pzusa]");
    if (pzu) { const [i, k] = pzu.dataset.assPzusa.split("|").map(Number), p = pratica(A.aperta), d = p && datiComputo(p), v = d && d.voci[i], x = A.pzRis && A.pzRis.L[k]; if (!v || !x) return;
      v.cod = x.cod; v.pu = String(x.prezzo).replace(".", ","); if (UM_PZ(x.um)) v.um = UM_PZ(x.um); if (!String(v.descr || "").trim()) v.descr = x.descr; v.nota = `Prezzario Campania ${window.PREZZARIO.stato().anno}, voce ${x.cod}`;
      A.pzRis = null; p.agg = Date.now(); salvaLista(); aggiorna(); return; }
    const cd = t.closest("[data-cdel]");
    if (cd) { if (confirm("Eliminare questa voce?")) { datiComputo(pratica(A.aperta)).voci.splice(+cd.dataset.cdel, 1); salvaLista(); aggiorna(); } return; }
    if (t.closest("[data-ass-proponi]")) { proponiVoci(); return; }
    const ca2 = t.closest("[data-cadd2]");
    if (ca2) { const p = pratica(A.aperta), imp = ($("#cmp-imp") || {}).value; if (!p || !numC(imp)) { alert("Scrivi l'importo."); return; } const c = p.comp = p.comp || {}; (c[ca2.dataset.cadd2] = c[ca2.dataset.cadd2] || []).push({ imp, data: ($("#cmp-data") || {}).value ? new Date($("#cmp-data").value).toLocaleDateString("it-IT") : "", nota: (($("#cmp-nota") || {}).value || "").slice(0, 80) }); p.agg = Date.now(); salvaLista(); aggiorna(); return; }
    const cdx = t.closest("[data-cdx]");
    if (cdx) { const [tipo, i] = cdx.dataset.cdx.split(":"); const p = pratica(A.aperta); if (p && confirm("Eliminare questa voce?")) { p.comp[tipo].splice(+i, 1); salvaLista(); aggiorna(); } return; }
    const ct = t.closest("[data-ctab]");
    if (ct) { salvaLista(); A.ctab = ct.dataset.ctab; A.errore = ""; aggiorna(); window.scrollTo(0, 0); return; }
    if (t.closest("[data-caadd]")) { const d = datiComputo(pratica(A.aperta)), v = d.voci[Math.min(A.anVoce || 0, d.voci.length - 1)]; (v.an = v.an || []).push({ t: "mo" }); salvaLista(); aggiorna(); return; }
    const cad = t.closest("[data-cardel]");
    if (cad) { const d = datiComputo(pratica(A.aperta)), v = d.voci[Math.min(A.anVoce || 0, d.voci.length - 1)]; v.an.splice(+cad.dataset.cardel, 1); salvaLista(); aggiorna(); return; }
    if (t.closest("[data-ass-anai]")) { proponiAnalisi(); return; }
    if (t.closest("[data-caapplica]")) { const d = datiComputo(pratica(A.aperta)), v = d.voci[Math.min(A.anVoce || 0, d.voci.length - 1)], c = calcAnalisi(v); if (c.prezzo > 0) { v.pu = n2(c.prezzo).replace(/\./g, ""); v.mo = n2(c.moPerc).replace(/\./g, ""); salvaLista(); A.ctab = "computo"; aggiorna(); } else { A.errore = "L'analisi è vuota."; aggiorna(); } return; }
    if (t.closest("[data-coadd]")) { const d = datiComputo(pratica(A.aperta)); (d.offerte = d.offerte || []).push({ modo: "rib" }); salvaLista(); aggiorna(); return; }
    const cod = t.closest("[data-codel]");
    if (cod) { const d = datiComputo(pratica(A.aperta)); if (confirm("Eliminare questa offerta?")) { d.offerte.splice(+cod.dataset.codel, 1); if (d.agg !== undefined && d.agg >= d.offerte.length) delete d.agg; salvaLista(); aggiorna(); } return; }
    const cag = t.closest("[data-coagg]");
    if (cag) { const d = datiComputo(pratica(A.aperta)), k = +cag.dataset.coagg; if (d.agg === k) delete d.agg; else d.agg = k; salvaLista(); aggiorna(); return; }
    if (t.closest("[data-saladd]")) { const d = datiComputo(pratica(A.aperta)); d.sal = d.sal || []; const prec = d.sal[d.sal.length - 1]; d.sal.push({ data: new Date().toISOString().slice(0, 10), q: prec ? { ...prec.q } : {} }); A.salN = d.sal.length - 1; salvaLista(); aggiorna(); return; }
    const sn = t.closest("[data-saln]");
    if (sn) { A.salN = +sn.dataset.saln; aggiorna(); return; }
    const sa = t.closest("[data-salall]");
    if (sa) { const [k, i] = sa.dataset.salall.split(":"); const d = datiComputo(pratica(A.aperta)); (d.sal[+k].q = d.sal[+k].q || {})[i] = n2(quantita(d.voci[+i])).replace(/\./g, ""); salvaLista(); const y = window.scrollY; aggiorna(); window.scrollTo(0, y); return; }
    const sd = t.closest("[data-saldel]");
    if (sd) { const d = datiComputo(pratica(A.aperta)); if (confirm("Eliminare questo SAL?")) { d.sal.splice(+sd.dataset.saldel, 1); A.salN = d.sal.length - 1; salvaLista(); aggiorna(); } return; }
    if (t.closest("[data-ass-disc]")) { const d = datiComputo(pratica(A.aperta)); if (!d.voci.length) { A.errore = "Aggiungi prima le voci del computo."; aggiorna(); return; } A.modulo = null; aggiorna(); invia("", { azione: "disciplinare", extra: "VOCI DEL COMPUTO:\n" + d.voci.map((v, i) => `${i + 1}. [${v.cap || "-"}] ${v.descr} (${v.um})`).join("\n") }); return; }
    const ce2 = t.closest("[data-cexp]");
    if (ce2) { salvaLista(); esportaComputo(ce2.dataset.cexp); return; }
    const az = t.closest("[data-ass-az]");
    if (az) { A.azApert = false; invia(($("#ass-in") || {}).value, { azione: az.dataset.assAz }); return; }
    const dd = t.closest("[data-ass-docdel]");
    if (dd) { delDoc(dd.dataset.assDocdel).then(() => caricaDocs(A.aperta)); return; }
    const wd = t.closest("[data-ass-word]");
    if (wd) { const m = msgs()[+wd.dataset.assWord]; if (m) scaricaWord(compila(m.t, A.aperta, m.mid), eDoc(m) ? titoloDoc(m).replace(/^\S+\s/, "") : ""); return; }
    if (t.closest("[data-ass-salva]")) {
      const val = (id) => (($(id) || {}).value || "").replace(/\s+/g, ""), v = val("#ass-key"), o = val("#ass-okey"), g = val("#ass-gkey"), sn = val("#ass-skey"), co = val("#ass-ckey"), za = val("#ass-zkey"), wu = (($("#ass-wurl") || {}).value || "").trim(), wk = val("#ass-wkey"), tv = val("#ass-tkey"), ji = val("#ass-jkey"), xe = val("#ass-xkey"), fc = val("#ass-fkey");
      if (v && !/^(AIza[\w-]{20,}|AQ\.[\w.-]{20,})$/.test(v)) { A.errore = "La chiave Google non sembra corretta: deve iniziare con AQ. oppure AIza (copiala intera, senza spazi)."; aggiorna(); return; }
      if (o && !/^sk-or-[\w-]{20,}$/.test(o)) { A.errore = "La chiave OpenRouter non sembra corretta: deve iniziare con sk-or- (copiala intera, senza spazi)."; aggiorna(); return; }
      if (g && !/^gsk_\w{20,}$/.test(g)) { A.errore = "La chiave Groq non sembra corretta: deve iniziare con gsk_ (copiala intera, senza spazi)."; aggiorna(); return; }
      if (sn && sn.length < 20) { A.errore = "La chiave SambaNova sembra troppo corta: copiala intera."; aggiorna(); return; }
      if (co && co.length < 20) { A.errore = "La chiave Cohere sembra troppo corta: copiala intera."; aggiorna(); return; }
      if (tv && !/^tvly-[\w-]{10,}$/.test(tv)) { A.errore = "La chiave Tavily non sembra corretta: deve iniziare con tvly-."; aggiorna(); return; }
      if (ji && !/^jina_\w{10,}$/.test(ji)) { A.errore = "La chiave Jina non sembra corretta: deve iniziare con jina_."; aggiorna(); return; }
      if (za && za.length < 20) { A.errore = "La chiave Z.ai sembra troppo corta: copiala intera."; aggiorna(); return; }
      const exK = EXTRA.filter((x) => x.k).map((x) => [x, val("#ass-" + x.k)]);
      if (exK.some(([x, kv]) => kv && kv.length < 16)) { A.errore = "Una delle chiavi delle altre IA gratuite sembra troppo corta: copiala intera."; aggiorna(); return; }
      if ($("#ass-libere")) put("ass_libere", !!$("#ass-libere").checked);
      const ponteV = (($("#ass-ponte") || {}).value || "").trim(), pontePrima = get("ass_ponte", ""); if ($("#ass-ponte") && ponteV !== pontePrima) { put("ass_ponte", ponteV); const sk0 = get("ass_skip", {}); Object.keys(sk0).filter((k) => /^(kilo|nvidia|sambanova|zai|pollinations|exa|firecrawl)(#|$)/.test(k)).forEach((k) => delete sk0[k]); put("ass_skip", sk0); }
      if (!v && !o && !g && !sn && !co && !za && !wu && !wk && !tv && !ji && !xe && !fc && !exK.some(([, kv]) => kv) && !haIA()) { A.errore = "Incolla almeno una chiave (meglio quella di Google)."; aggiorna(); return; }
      const sk = get("ass_skip", {});
      if (v) { put(K.key, v); localStorage.removeItem(K.mod); }
      if (o) { put(K.okey, o); delete sk.openrouter; }
      if (g) { put(K.gkey, g); delete sk.groq; }
      if (sn) { put(K.skey, sn); delete sk.sambanova; localStorage.removeItem("ass_mod_sambanova"); }
      if (co) { put(K.ckey, co); delete sk.cohere; localStorage.removeItem("ass_mod_cohere"); }
      if (za) { put(K.zkey, za); delete sk.zai; }
      exK.forEach(([x, kv]) => { if (kv) { put(K[x.k], kv); delete sk[x.id]; } });
      const wuPrima = get(K.wurl, ""); if ($("#ass-wurl")) { put(K.wurl, wu); if (wu !== wuPrima) delete sk.omniroute; }
      if (wk) { put(K.wkey, wk); delete sk.omniroute; }
      if ($("#ass-wmod")) put(K.wmod, (($("#ass-wmod") || {}).value || "").trim() || "auto");
      if (tv) { put(K.tkey, tv); delete sk.tavily; }
      if (ji) { put(K.jkey, ji); delete sk.jina; }
      if (xe) { put(K.xkey, xe); delete sk.exa; }
      if (fc) { put(K.fkey, fc); delete sk.firecrawl; }
      put("ass_ordine", ($("#ass-ordine") || {}).value || get("ass_ordine", "riserve"));
      if ($("#ass-omod")) put("ass_omod", $("#ass-omod").value);
      const PI = get("ass_piu", {}); let piuN = 0;
      for (const kn of PIU) { const kv = val("#ass-piu-" + kn); if (!kv) continue; if (kv.length < 16) { A.errore = "Una delle chiavi in più sembra troppo corta: copiala intera."; aggiorna(); return; } if (kv !== get(K[kn], "") && !(PI[kn] || []).includes(kv)) { PI[kn] = [...(PI[kn] || []), kv].slice(0, 4); piuN++; } }
      if (piuN) put("ass_piu", PI);
      put("ass_skip", sk); A.errore = "";
      const salv = [ponteV !== pontePrima && (ponteV ? "ponte" : "ponte tolto"), piuN && (piuN === 1 ? "una chiave in più" : piuN + " chiavi in più"), ...exK.filter(([, kv]) => kv).map(([x]) => x.nome), wu && wu !== wuPrima && "OmniRoute", wk && "chiave OmniRoute", v && "Google", o && "OpenRouter", g && "Groq", sn && "SambaNova", co && "Cohere", za && "Z.ai", tv && "Tavily", xe && "Exa", fc && "Firecrawl", ji && "Jina"].filter(Boolean);
      if (salv.length) { A.impost = true; A.okChiavi = "✅ Salvata: " + salv.join(", ") + ". Qui sotto vedi lo stato di tutte le chiavi; tocca Chiudi quando hai finito."; aggiorna(); const b = $("#studio-box"); if (b) b.scrollIntoView({ block: "start" }); }
      else { A.impost = false; aggiorna(); }
      return;
    }
    const kp = t.closest("[data-ass-kpiu]"); if (kp) { e.preventDefault(); const bx = $("#ass-kpbox-" + kp.dataset.assKpiu); if (bx) { bx.hidden = false; const i = bx.querySelector("input"); if (i) i.focus(); } kp.hidden = true; return; }
    const kx = t.closest("[data-ass-kpiux]"); if (kx) { e.preventDefault(); const [kn, i] = kx.dataset.assKpiux.split(":"), PI = get("ass_piu", {}); (PI[kn] || []).splice(+i, 1); put("ass_piu", PI); A.okChiavi = "🗑️ Chiave in più tolta."; aggiorna(); return; }
    const kc = t.closest("[data-ass-kcambia]"); if (kc) { e.preventDefault(); const bx = $("#ass-kbox-" + kc.dataset.assKcambia); if (bx) { bx.hidden = false; const i = bx.querySelector("input"); if (i) i.focus(); } kc.disabled = true; return; }
    if (t.closest("[data-ass-provaw]")) { e.preventDefault(); const es = (t.closest(".ass-kcard") || document).querySelector(".ass-kesito"); A.esitoWeb = t.closest(".ass-kcard") && es ? es.id.replace("ass-esito-", "") : ""; provaWeb(); return; }
    const pf = t.closest("[data-ass-provaf]"); if (pf) { e.preventDefault(); provaForn(pf.dataset.assProvaf); return; }
    if (t.closest("[data-ass-provaponte]")) { e.preventDefault(); provaPonte(); return; }
    if (t.closest("[data-ass-copiaponte]")) { e.preventDefault(); const b = t.closest("[data-ass-copiaponte]"), fatto = () => { b.textContent = "✅ Codice copiato: ora apri Cloudflare"; };
      codicePonte().then((cod) => (navigator.clipboard ? navigator.clipboard.writeText(cod) : Promise.reject()).then(fatto).catch(() => { const ta = document.createElement("textarea"); ta.value = cod; document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); fatto(); } catch (x) {} ta.remove(); })).catch(() => { b.textContent = "⚠️ Non riesco a leggere il codice: riprova con internet"; }); return; }
    if (t.closest("[data-ass-h24prova]")) { e.preventDefault(); const v = (($("#ass-ponte") || {}).value || "").trim(); if (v) put("ass_ponte", v); provaUfficio(); return; }
    if (t.closest("[data-ass-h24ctrl]")) { e.preventDefault(); controllaUfficio(); return; }
    if (t.closest("[data-ass-h24tog]")) { e.preventDefault(); put("ass_h24", get("ass_h24", "si") === "si" ? "no" : "si"); const b = t.closest("[data-ass-h24tog]"), on = get("ass_h24", "si") === "si"; b.classList.toggle("on", on); b.textContent = on ? "Acceso" : "Spento"; return; }
    if (t.closest("[data-ass-esame-auto]")) { e.preventDefault(); put("ass_esame_auto", !get("ass_esame_auto", true)); aggiorna(); return; }
    if (t.closest("[data-ass-esame]") && !t.closest("[data-ass-esame-auto]")) { e.preventDefault(); const b = t.closest("[data-ass-esame]"); b.disabled = true; esameIA().catch((x) => { A.esameRis = "⚠️ " + esc(x.message || x); }).finally(() => { b.disabled = false; aggiorna(); }); return; }
    if (t.closest("[data-ass-provatutte]")) { e.preventDefault(); const b = t.closest("[data-ass-provatutte]"); b.disabled = true; provaTutte().finally(() => { b.disabled = false; }); return; }
    if (t.closest("[data-ass-provag]")) { e.preventDefault(); provaGoogle(); return; }
    if (t.closest("[data-ass-orprova]")) { e.preventDefault(); A.esitoOR = !!t.closest(".ass-kcard"); provaOR(); return; }
    if (t.closest("[data-ass-oragg]")) { e.preventDefault(); const i = $("#ass-orinfo"); if (i) i.textContent = "⏳ Leggo l'elenco aggiornato…"; modelliOR(true).then((c) => { riempiOR(); if (i) i.textContent = `Elenco aggiornato: ${c.tutti.length} modelli gratuiti disponibili oggi.`; }).catch(() => { if (i) i.textContent = "Non riesco a leggere l'elenco adesso: riprova tra poco."; }); return; }
    if (t.closest("[data-ass-chiudimp]")) { A.okChiavi = ""; A.impost = false; A.errore = ""; aggiorna(); return; }
    if (t.closest("[data-ass-togliris]")) {
      [K.wurl, K.wkey, K.wmod, K.kkey, K.rkey, K.nkey, K.lkey, K.okey, K.gkey, K.skey, K.ckey, K.zkey, K.tkey, K.jkey, K.xkey, K.fkey, K.pokey].forEach((k) => localStorage.removeItem(k)); if (!haIA()) A.impost = true; aggiorna(); return;
    }
    const pl = t.closest("[data-ass-parla]");
    if (pl) { A.fig = pl.dataset.assParla; put(K.fig, A.fig); aggiorna(); const i = $("#ass-in"); if (i) i.focus(); return; }
    if (t.closest("[data-ass-q]")) { e.preventDefault(); const h = t.closest(".ass-campo").querySelector(".ass-hint"); if (h) h.hidden = !h.hidden; return; }
    const gu = t.closest("[data-ass-guida]");
    if (gu) { const mid = gu.dataset.assGuida, m = MOD()[mid], p = pratica(A.aperta); if (!m || !p) return; A.modulo = null;
      invia(`Spiegami come procedere nel mio caso per: ${m.nome}`, { extra: `Sto compilando il modello "${m.nome}" (${m.norma || ""}). Spiegami passo passo come procedere nel MIO caso con i dati inseriti finora: cosa manca e quali dati raccogliere, cosa verificare prima, a quale ufficio e come si presenta, tempi, costi, errori da evitare. Spiega i termini tecnici di altre professioni in modo semplice ma senza banalizzare: chi legge è un tecnico edile esperto, non del settore specifico.\nDati inseriti:\n${datiPerIA(p, mid)}` }); return; }
    if (t.closest("[data-ass-auto]")) { put("ass_entrano", !entrano()); aggiorna(); return; }
    const osv = t.closest("[data-ass-oppsvil]");
    if (osv) { const M = msgs(), m = M[+osv.dataset.assOppsvil]; if (m && m.opp) invia(promptProposta(m.opp), { fig: m.oppChi || m.fig || A.fig, nascondi: true, intervento: "💡 proposta dello studio, chiesta da te", web: true, webFacoltativo: true }); return; }
    if (t.closest("[data-ass-chiama]")) { A.chiama = !A.chiama; aggiorna(); return; }
    const ag = t.closest("[data-ass-aggiungi]");
    if (ag) { const p = pratica(A.aperta); if (p) { p.team = [...new Set([...(p.team || []), ag.dataset.assAggiungi])]; salvaLista(); A.fig = ag.dataset.assAggiungi; A.chiama = false; aggiorna(); } return; }
    if (t.closest("[data-ass-riunione]")) { riunione(($("#ass-in") || {}).value); return; }
    if (t.closest("[data-ass-4voci]")) { quattroVoci(($("#ass-in") || {}).value); return; }
    const bu = t.closest("[data-ass-bussa]");
    if (bu) {
      const [i, k] = bu.dataset.assBussa.split(":").map(Number), M = msgs(), c = M[i] && M[i].coinv && M[i].coinv[k];
      if (c) { const chi = FIGURE.find((x) => x.id === (M[i].fig || pratica(A.aperta).fig)); c.fatto = true; put("ass_p_" + A.aperta, M); A.fig = c.id;
        invia(`Il collega ${chi ? chi.nome : ""} ti ha chiamato in questa pratica: "${c.m}". Intervieni dal tuo punto di vista sulla base della conversazione: cosa va considerato, rischi, cosa serve fare.`, { fig: c.id, nascondi: true, intervento: `chiamato da ${chi ? chi.nome : "un collega"}` }); }
      return;
    }
    const cmp = t.closest("[data-compadd]");
    if (cmp) { const p = pratica(A.aperta), v = ($("#ass-comp-in") || {}).value; if (p && v && v.trim()) { (p.compiti = p.compiti || []).push({ cr: Date.now(), fig: ($("#ass-comp-fig") || {}).value || "", t: v.trim().slice(0, 160), q: "", d: ($("#ass-comp-data") || {}).value || "", ok: false }); salvaLista(); aggiorna(); } return; }
    const cdl = t.closest("[data-compdel]");
    if (cdl) { e.preventDefault(); const p = pratica(A.aperta); p.compiti.splice(+cdl.dataset.compdel, 1); salvaLista(); aggiorna(); return; }
    if (t.closest("[data-ass-invia]")) { invia(($("#ass-in") || {}).value); return; }
    const es = t.closest("[data-ass-es]");
    if (es) { invia(es.dataset.assEs); return; }
    if (t.closest("[data-ass-stop]")) { A.annullato = true; if (window.Locale && Locale.ferma) Locale.ferma(); if (A.ctrl) A.ctrl.abort(); (A.ctrls || []).forEach((c) => c.abort()); return; }
    if (t.closest("[data-ass-imp]")) { A.okChiavi = ""; A.impost = true; aggiorna(); return; }
    if (t.closest("[data-ass-provavoce]")) { zitto(); const f = figura(); leggi(`Buongiorno, sono ${f.nome.toLowerCase().startsWith("assistente") ? "l'" + f.nome.toLowerCase() : "il " + f.nome.toLowerCase()} dello studio. Questa è la voce con cui ti leggerò le risposte: dimmi se il ritmo ti va bene.`, "prova", f.id); return; }
    const vb = t.closest("[data-ass-voce]");
    if (vb) { const i = +vb.dataset.assVoce, id = A.aperta + ":" + i; if (L && L.pid === A.aperta && L.mi === i) { L.stato === "pausa" ? riprendiLettura() : pausaLettura(); } else { const m = msgs()[i]; if (parlaVoce(m)) ascoltaDa(A.aperta, i); else { zitto(true); if (m) leggi(compila(m.t, A.aperta, m.mid), id, m.fig || (pratica(A.aperta) || {}).fig); } } aggiorna(); return; }
    const wa = t.closest("[data-ass-wa]");
    if (wa) {
      const id = wa.dataset.assWa, el = $("#" + id), txt = el ? el.value.trim() : "";
      if (V.rec && V.recCampo === id) { try { V.rec.stop(); } catch (e2) {} return; }
      if (!txt) { if (V.libere && id === "ass-in") { V.libPausa = false; detta(id, null, true); } else detta(id, () => {}); return; }
      if (id === "ass-in") { if (/^\s*(fine|chiudi(amo)?|termina) (la )?riunione\b/i.test(txt)) { A.bozza = ""; chiudiRiunione(); } else { A.bozza = ""; invia(txt); } }
      else { A.accTesto = ""; accogli(txt, { voce: V.on }); }
      return;
    }
    const mic = t.closest("[data-ass-mic]");
    if (mic) { const id = mic.dataset.assMic; detta(id, id === "ass-in" ? (x) => { if (/\b(fine|chiudi(amo)?|termina) (la )?riunione\b|\babbiamo finito\b/i.test(x)) chiudiRiunione(); else invia(x); } : (x) => accogli(x, { voce: true })); return; }
    const cp = t.closest("[data-ass-copia]");
    if (cp) { const m = msgs()[+cp.dataset.assCopia]; if (m && navigator.clipboard) navigator.clipboard.writeText(compila(m.t, A.aperta, m.mid).replace(/\s?\[[NAB]\d+\]/g, "")); cp.textContent = "Copiato ✓"; return; }
    const an = t.closest("[data-anews]");
    if (an) { e.preventDefault(); const n = state.news.find((x) => x.id === an.dataset.anews); if (n) apriNews(n); }
  });
})();
