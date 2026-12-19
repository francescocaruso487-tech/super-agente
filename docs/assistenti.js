/* Assistenti professionali: chat con IA (Google Gemini, chiave personale salvata solo sul telefono).
   Prima di rispondere cerca tra notizie, atti e bandi raccolti dall'app e li passa all'IA come aggiornamenti. */
(() => {
  const { FIGURE, FONTI, PERSONE, EXTRA_RUOLO, SOFTWARE, C_CAMPI, TIPI_C, I_CAMPI, T_CAMPI, SEZ_C, STATI } = window.AssDati; // docs/figure.js (v329)
  FIGURE.forEach((f) => { const P = PERSONE[f.id]; if (P) { f.stanza = P[0]; f.chips = P[1]; f.comp = P[1].join(", ").toLowerCase(); } if (EXTRA_RUOLO[f.id]) f.ruolo += EXTRA_RUOLO[f.id]; });
  const nomeP = (x) => (x || {}).nome || "";
  if (window.MODELLI) ["pos", "pimus", "scavi", "demolizioni", "duvri", "computo"].forEach((k) => { const m = window.MODELLI[k]; if (m && m.per && !m.per.includes("costruttore")) m.per.push("costruttore"); });
  if (window.CALCOLI) window.CALCOLI.CALC.forEach((c) => { if (["iva", "interessi", "combinazioni", "trave", "costoaz"].includes(c.id) && !c.per.includes("costruttore")) c.per.push("costruttore"); });
  const STOP = new Set("il lo la i gli le un uno una di a da in con su per tra fra e o ma se che chi cui non come cosa quale quali quanto quando dove perché perche è sono ho hai ha abbiamo mi ti ci vi si del dello della dei degli delle al allo alla ai agli alle dal dallo dalla dai dagli dalle nel nello nella nei negli nelle sul sullo sulla sui sugli sulle col questo questa questi queste quello quella devo posso serve servono fare faccio può puo deve io tu lui lei noi voi loro mio mia suo sua più piu anche ancora già gia ogni tutto tutti tutte".split(" "));
  const K = { key: "ass_key", chat: "ass_chat", fig: "ass_fig", mod: "ass_modello", okey: "ass_okey", gkey: "ass_gkey", skey: "ass_skey", ckey: "ass_ckey", zkey: "ass_zkey", wurl: "ass_wurl", wkey: "ass_wkey", wmod: "ass_wmod", kkey: "ass_kkey", rkey: "ass_rkey", nkey: "ass_nkey", lkey: "ass_lkey", mkey: "ass_mkey", tkey: "ass_tkey", jkey: "ass_jkey", pokey: "ass_pokey", xkey: "ass_xkey", fkey: "ass_fkey", clkey: "ass_clkey", vakey: "ass_vakey" };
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
  { let _er = ""; Object.defineProperty(A, "errore", { get: () => _er, set: (v) => { _er = window.Italiano && typeof v === "string" ? Italiano.traduci(v) : v; }, enumerable: true, configurable: true }); } // v424: ogni errore mostrato è in italiano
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
    { id: "requesty", nome: "Requesty", url: "https://router.requesty.ai/v1", k: "rkey", online: gratisVerificato, mod: ["google/gemma-4-31b-it", "nvidia/nemotron-3-ultra-550b-a55b", "nvidia/nemotron-3.5-lightning-30b-a3b"], ic: "🔴", lim: "circa 200 al giorno", link: "https://app.requesty.ai/api-keys", d: "circa 200 richieste gratis al giorno: usa solo i modelli che risultano a prezzo zero (catalogo gratuito)" },
    // 💪 v224: NVIDIA ora ha gratis anche DeepSeek V4 e Kimi K3 (tra i più forti): l'elenco si legge online, questi davanti
    { id: "nvidia", nome: "NVIDIA", url: "https://integrate.api.nvidia.com/v1", k: "nkey", online: (m) => /deepseek-v4|kimi-k[23]|nemotron-3|qwen3\.[5-9]|glm-5/i.test(m), mod: ["deepseek-ai/deepseek-v4-pro", "moonshotai/kimi-k3", "deepseek-ai/deepseek-v4-flash", "nvidia/nemotron-3.5-super-vl-120b-a12b"], ic: "🟩", lim: "circa 40 al minuto", link: "https://build.nvidia.com/settings/api-keys", d: "DeepSeek V4, Kimi K3 e Nemotron gratis (circa 40 al minuto)" },
    // 🌱 v224: Pollinations, chiave gratuita senza carta (quella «pk_» è fatta per le app nel browser); i modelli gratuiti si leggono online
    { id: "pollinations", nome: "Pollinations", url: "https://gen.pollinations.ai/v1", k: "pokey", online: (m) => !/openai|gpt|gemini|grok|claude|midijourney|audio|roblox|evil|unity|search|image/i.test(m), mod: ["kimi", "glm", "deepseek", "mistral"], ic: "🌱", lim: "gratis con limite giornaliero (pollen)", link: "https://enter.pollinations.ai", d: "Kimi, GLM, DeepSeek e Mistral gratis, chiave senza carta" },
    { id: "clod", nome: "CLōD", url: "https://api.clod.io/v1", k: "clkey", mod: ["clod/gemma-4-31b-it", "clod/qwen3p5-9b", "clod/trinity-mini"], ic: "🍁", lim: "50 richieste al giorno", link: "https://clod.io", d: "Gemma 4 e Qwen gratis, chiave senza carta (50 richieste al giorno)" },
    { id: "vaaya", nome: "Vaaya", url: "https://vaaya.ai/api/llm/v1", k: "vakey", online: gratisVerificato, mod: ["openai/gpt-oss-120b:free", "deepseek/deepseek-v4-flash:free", "google/gemma-4-26b-a4b-it:free"], ic: "🌊", lim: "200 mila token al giorno", link: "https://vaaya.ai", d: "GPT-OSS 120B, DeepSeek e Gemma gratis, senza carta (serve un account GitHub di almeno 90 giorni)" },
    { id: "sealion", nome: "SEA-LION", url: "https://api.sea-lion.ai/v1", k: "lkey", mod: ["aisingapore/Qwen-SEA-LION-v4.5-27B-IT", "aisingapore/Llama-SEA-LION-v3.5-70B-R"], ic: "🦁", lim: "gratis con limite per minuto", link: "https://playground.sea-lion.ai/key-manager", d: "Qwen e Llama gratis (progetto pubblico di Singapore)" },
  ];
  // elenco dei modelli gratuiti letto online (Kilo e OVHcloud lo pubblicano senza chiave), un giorno in memoria; i preferiti restano davanti
  // ⚡ elenco modelli che non risponde: non si riprova a ogni messaggio (prima ogni domanda poteva aspettare 15 s per fornitore prima di partire)
  // v433 catalogo gratuito: un modello di un router entra solo se l'elenco ufficiale dice che costa zero (prezzo 0 o :free); senza prezzo scritto non si fida
  function gratisVerificato(id, m) {
    if (/:free$/.test(id)) return true;
    const pr = (m && (m.pricing || m.price)) || {}, v = [m && m.input_price, m && m.output_price, pr.prompt, pr.completion, pr.input, pr.output].filter((x) => x !== undefined && x !== null && x !== "");
    return v.length >= 2 && v.every((x) => Number(x) === 0);
  }
  const modKO = {}; const modFallito = (id) => modKO[id] && Date.now() - modKO[id] < 30 * 6e4;
  async function modelliEx(x) {
    if (!x.online) return x.mod;
    const c = get("ass_mod_" + x.id, null); if (c && Date.now() - c.t < 864e5 && c.lista.length) return c.lista;
    if (modFallito(x.id)) return x.mod;
    try {
      const kk = (x.k ? get(K[x.k], "") : "") || x.anon || "", r = await conTempo(x.url + "/models", kk ? { headers: { Authorization: "Bearer " + kk } } : {}, 15000); if (!r.ok) throw new Error();
      const ids = ((await r.json()).data || []).filter((m) => m && m.id && x.online(m.id, m)).map((m) => m.id).filter((m) => m && !/embed|whisper|rerank|guard|safety|vl\b|-vl|vision|tts|audio|image|coder|\b[1-7]b\b/i.test(m));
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
  // v431+: Pezzo staccato: ass-cervello-pallini.js → docs/ass-cervello-pallini.js
  const { cervello, nTit, archiviaC, scriviCervello, estraiCervello, giardiniere, renderCervello, statoTecnici, pallino, pannelloSquadraStato, striscia, estraiCoinv, modelli, ponte, cfURL, cfOn, CF_MOD, segnaCF, codicePonte, provaPonte, conTempo, passo, chiama, rispondi, jsonDa, normTag, jsonOk, OR_AUTO, modelliGroq, nomeOR, modelliOR, queryDa, cacheW, cercaWeb, SN_MOD, ZA_MOD, CO_MOD, modelliForn, listaOR, chiamaOAI, rispondiRiserve, md } = window.AssCervelloPallini({ FIGURE, SOFTWARE, SEZ_C, STATI, K, get, put, A, API, OR, GQ, SN, CO, ZA, omniURL, EXTRA, modKO, modFallito, modelliEx, libere, chiaviDi, bid, voto, punteggioPer, settoreCorrente, usaExtra, riserve, haCercaWeb, haIA, figura, nuovoId, PR, msgsDi, pratica, CL, cliente, istrNuove, istrAnagrafica, oggi, cerca, contesto, squadra, normQ, notizieFiguraLarga, fidDi, pallFid, lezioniDi, promuoviLezioni, aPagamento: (...a) => aPagamento(...a), MOD: (...a) => MOD(...a), azzeraSez: (...a) => azzeraSez(...a), elencoCalcoli: (...a) => elencoCalcoli(...a), aggiorna, istrFaldone: (...a) => istrFaldone(...a), get LIMITI() { return LIMITI; }, get ICONA() { return ICONA; }, contaUso: (...a) => contaUso(...a), istrPersDi: (...a) => istrPersDi(...a), luogoIA: (...a) => luogoIA(...a), studioDi: (...a) => studioDi(...a), normeRecenti: (...a) => normeRecenti(...a), pannelloTraguardi: (...a) => pannelloTraguardi(...a), istrSquadra: (...a) => istrSquadra(...a), pannelloCervelli: (...a) => pannelloCervelli(...a), renderComuni: (...a) => renderComuni(...a), titolare: (...a) => titolare(...a), istrSera: (...a) => istrSera(...a), istrObiettivi: (...a) => istrObiettivi(...a), pannelloObiettivi: (...a) => pannelloObiettivi(...a), istrScheda: (...a) => istrScheda(...a), problema: (...a) => problema(...a), maschera: (...a) => maschera(...a), competenze: (...a) => competenze(...a), appreseDi: (...a) => appreseDi(...a), nomeFig: (...a) => nomeFig(...a), finoStrati: (...a) => finoStrati(...a), cercaStoria: (...a) => cercaStoria(...a) });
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
  // v431+: Modelli guidati e computo metrico (analisi prezzi, offerte, contabilità) dell'Assistente → docs/ass-modelli.js
  const { MOD, numIt, euro, n2, datiMod, valore, campiMod, completezza, risolviMod, datiPerIA, renderModulo, salvaCampoMod, salvaListaPresto, UM, datiComputo, quantita, totaliComputo, calcAnalisi, htmlQuadroComparativo, htmlSal, proponiAnalisi } = window.AssModelli({ A, salvaLista, pratica, CL, cliente, intestazione, tecnico, normQ, rispondi, bloccoPrezzario: (...a) => bloccoPrezzario(...a), risultatiPrezzario: (...a) => risultatiPrezzario(...a), capsHtml: (...a) => capsHtml(...a), renderPratica, aggiorna });
  // v431+: Prezzario ufficiale → docs/ass-prezzario.js
  const { UM_PZ, bloccoPrezzario, risultatiPrezzario, capsHtml, aggiornaComputoDom, salvaCampoComputo, esportaComputo, proponiVoci, azzeraSez, render, campi, leggiCampi, moduloCliente, eur, numC, contiPratica, renderCompensi, MODELLI_PRATICA, applicaModello, PAROLE, smista, sceltaTecnicoIA, tecnicoPerDomanda, collegati, elencoCalcoli, eseguiCalcolo, aggiornaScadenze, dataDaTesto, scadenzeCliente, icsCompito, icsEventi, messaggioDocumenti, inSospeso, docInCorso, statoPratica } = window.AssPrezzario({ FIGURE, FONTI, SOFTWARE, I_CAMPI, T_CAMPI, STOP, K, get, put, A, haIA, figura, nuovoId, PR, salvaLista, msgsDi, pratica, addDoc, caricaDocs, CL, cliente, formCliente, intestazione, tecnico, segnaposto, compila, dataB, squadra, normQ, notizieFiguraLarga, videoFigura, cervello, renderCervello, statoTecnici, pallino, pannelloSquadraStato, rispondi, md, schermataChiave, MOD, numIt, euro, n2, datiMod, campiMod, completezza, renderModulo, salvaListaPresto, UM, datiComputo, quantita, totaliComputo, htmlQuadroComparativo, htmlSal, renderScrivania, renderPratica, aggiorna, nomeFile: (...a) => nomeFile(...a), chipUso: (...a) => chipUso(...a), pannelloUso: (...a) => pannelloUso(...a), istrPers: (...a) => istrPers(...a), minTempo: (...a) => minTempo(...a), fmtMin: (...a) => fmtMin(...a), nQ: (...a) => nQ(...a), pannelloCerca: (...a) => pannelloCerca(...a), luogoGiusto: (...a) => luogoGiusto(...a), haPunto: (...a) => haPunto(...a), aggiornaLuogo: (...a) => aggiornaLuogo(...a), studioDi: (...a) => studioDi(...a), capo: (...a) => capo(...a), dIt: (...a) => dIt(...a), bloccoDopo: (...a) => bloccoDopo(...a), bloccoDocumenti: (...a) => bloccoDocumenti(...a), pannelloAvvisi: (...a) => pannelloAvvisi(...a), agenteNorme: (...a) => agenteNorme(...a), caffe: (...a) => caffe(...a), faseDi: (...a) => faseDi(...a), renderBacheca: (...a) => renderBacheca(...a), lunedi: (...a) => lunedi(...a), puntoSettimana: (...a) => puntoSettimana(...a), h24Attivo: (...a) => h24Attivo(...a), boxCondivisi: (...a) => boxCondivisi(...a), boxTelegram: (...a) => boxTelegram(...a), dormienti: (...a) => dormienti(...a), cardDormiente: (...a) => cardDormiente(...a), pannelloDormienti: (...a) => pannelloDormienti(...a), schedaAmico: (...a) => schedaAmico(...a), buongiorno: (...a) => buongiorno(...a), pannelloDiz: (...a) => pannelloDiz(...a), orariStudio: (...a) => orariStudio(...a), ymd: (...a) => ymd(...a), schedaDi: (...a) => schedaDi(...a), doppioControllo: (...a) => doppioControllo(...a), invia: (...a) => invia(...a), vaiUltimo: (...a) => vaiUltimo(...a), barraMsg: (...a) => barraMsg(...a), maschera: (...a) => maschera(...a), competenze: (...a) => competenze(...a), renderImparare: (...a) => renderImparare(...a), ingressoAuto: (...a) => ingressoAuto(...a), rispondiIngresso: (...a) => rispondiIngresso(...a), nomeFig: (...a) => nomeFig(...a) });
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
          ${(m.web || []).length ? `<div class="ass-fonti"><b>🌐 Dal web${m.d ? " · verificato il " + new Date(m.d).toLocaleDateString("it-IT", { day: "2-digit", month: "2-digit", year: "numeric" }) : ""}</b>${m.web.map((w) => `<a href="${esc(w.uri)}" target="_blank" rel="noopener">${esc((w.title || w.uri).slice(0, 80))}</a>`).join("")}</div>` : ""}
          ${(m.wf || []).length ? `<div class="ass-fonti"><b>🔎 Verificato sul web${m.d ? " il " + new Date(m.d).toLocaleDateString("it-IT", { day: "2-digit", month: "2-digit", year: "numeric" }) : ""}</b>${m.wf.map((w) => `<a href="${esc(w.u)}" target="_blank" rel="noopener">${esc(w.t || "fonte")}</a>`).join("")}</div>` : ""}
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

  // v431+: Faldone, carta intestata, PDF per i portali, moduli ufficiali → docs/ass-faldone.js
  const { STATI_DOC, catDa, titoloDoc, prodotti, checklistDoc, contaFaldone, istrFaldone, swPrompt, nomeFile, zipFaldone, cardDoc, anteprimaStile, compilaModulo, caricaPdfLib, pulisciWA, testoInPdf, creaPdfPortale, renderFaldone, LIMITI, ICONA, contaUso, usoOggi, chipUso, pannelloUso } = window.AssFaldone({ FIGURE, SOFTWARE, K, get, put, A, omniURL, EXTRA, punteggio, usaExtra, haCercaWeb, nuovoId, msgsDi, pratica, addDoc, caricaDocs, MB, AZIONI, tecnico, segnaposto, compila, dataB, squadra, normQ, rispondi, jsonOk, md, MOD, docInCorso, aggiorna, bloccoParcella: (...a) => bloccoParcella(...a), pannelloNorme: (...a) => pannelloNorme(...a), bloccoStrat: (...a) => bloccoStrat(...a), bloccoCkn: (...a) => bloccoCkn(...a), bloccoObiettivo: (...a) => bloccoObiettivo(...a), bloccoFunz: (...a) => bloccoFunz(...a), bloccoCliente: (...a) => bloccoCliente(...a), consumiPerTecnico: (...a) => consumiPerTecnico(...a), eDoc: (...a) => eDoc(...a), superato: (...a) => superato(...a), maschera: (...a) => maschera(...a), nomeFig: (...a) => nomeFig(...a), zipStore: (...a) => zipStore(...a), mdBlocchi, docxDa });
  // v431+: Pezzo staccato: ass-istruzioni-frasi.js → docs/ass-istruzioni-frasi.js
  const { istrPers, istrPersDi, minTempo, fmtMin, avviaFerma, conflitti, nQ, apriRisultato, pannelloCerca, frasiTutte, pannelloFrasi, inviaTesto, luogoGiusto, luogoFresco, haPunto, aggiornaLuogo, luogoIA, renderLuogo, renderCatasto, quadroDocx, apriMappa, programmaUfficio, trovaSullaMappa, catastaliDaTesto, studioDi, studioQuotidiano, tagliaImparare, studioSettore, pannelloStudio, bloccoParcella, capo, normeCitate, normeRecenti, normeLocale, verificaNormeWeb, pannelloNorme, testoPratica, avvisoNovita, titoloAnon, notifica, vantaggi, dIt, bloccoStrat, bloccoCkn, estraiObiettivo, bloccoObiettivo, funzionarioPresto, bloccoFunz, serveParere, pannelloTraguardi, bloccoDopo, bloccoDocumenti, squadraLog, istrSquadra, pannelloCervelli, renderComuni, pannelloVantaggi, pannelloAvvisi, agenteNorme, caffe, FASI, faseDi, spostaFase, renderBacheca, catturaVerifiche, pannelloVerifiche, cronoprogramma, collegamenti, lunedi, puntoSettimana, titolare, istrSera, h24Attivo, h24Chiama, h24ChatPresa, provaUfficio, controllaUfficio, schedaUfficio, boxCondivisi, bloccoCliente, boxTelegram, istrObiettivi, dormienti, cardDormiente, pannelloDormienti, schedaAmico, buongiorno, pannelloObiettivi, cacheGet, cachePut, correggiDettatura, pannelloDiz, pannelloSquadra, traduciSquadra, ascoltaSquadra, orariStudio, ymd, pannelloOrari, istrCorso, novitaCorso, pannelloCorso, schedaDi, istrScheda } = window.AssIstruzioniFrasi({ FIGURE, FONTI, K, get, put, A, libere, punteggio, punteggioPer, storiaEsami, registraEsame, esameDovuto, esameSeScaduto, andamento, haIA, nuovoId, PR, salvaLista, msgsDi, pratica, tx, addDoc, delDoc, caricaDocs, b64, STRUMENTI, AZIONI, CL, salvaClienti, cliente, tecnico, residenza, compila, oggi, parole, scaldaNotizie, normQ, fidDi, nTit, modelli, ponte, segnaCF, chiama, rispondi, jsonDa, normTag, jsonOk, md, ESAME_M, settoreDi, MOD, azzeraSez, eur, contiPratica, PAROLE, smista, aggiorna, NON_DOC, STATI_DOC, catDa, titoloDoc, prodotti, checklistDoc, caricaPdfLib, pulisciWA, testoInPdf, problema: (...a) => problema(...a), risolto: (...a) => risolto(...a), sisCtrl: (...a) => sisCtrl(...a), doppioControllo: (...a) => doppioControllo(...a), ctrlHtml: (...a) => ctrlHtml(...a), get LIVELLI() { return LIVELLI; }, livelloDa: (...a) => livelloDa(...a), get CRITERI_LIVELLO() { return CRITERI_LIVELLO; }, notificaLivello: (...a) => notificaLivello(...a), scadeEntro: (...a) => scadeEntro(...a), eDoc: (...a) => eDoc(...a), invia: (...a) => invia(...a), puoFig: (...a) => puoFig(...a), get V() { return V; }, modelloTTS, domaniNove: (...a) => domaniNove(...a), pulisciAudio, vaiUltimo: (...a) => vaiUltimo(...a), annota: (...a) => annota(...a), maschera: (...a) => maschera(...a), giaImparata: (...a) => giaImparata(...a), quandoLibero: (...a) => quandoLibero(...a), nomeFig: (...a) => nomeFig(...a), normN: (...a) => normN(...a), ricordaRichiesta: (...a) => ricordaRichiesta(...a), leggiFaldoneUno: (...a) => leggiFaldoneUno(...a), consegnaDocx: (...a) => consegnaDocx(...a), exifInfo: (...a) => exifInfo(...a), intestaDocx: (...a) => intestaDocx(...a), sopr: (...a) => sopr(...a), urlDoc: (...a) => urlDoc(...a) });
  // v431+: Pezzo staccato: ass-controlli.js → docs/ass-controlli.js
  const { controlliInvio, problema, risolto, sisCtrl, doppioControllo, consumiPerTecnico, schedaRisposta, ctrlHtml, controllaMsg, LIVELLI, livelloDa, CRITERI_LIVELLO, notificaLivello, scadeEntro, eDoc, superato, invia, entrano, puoFig, promptProposta, prossimoInCoda } = window.AssControlli({ FIGURE, get, put, A, riserve, haIA, nuovoId, PR, salvaLista, msgsDi, pratica, b64, AZIONI, salvaClienti, cliente, compila, oggi, estraiCervello, estraiCoinv, passo, rispondi, normTag, jsonOk, MOD, completezza, datiPerIA, smista, tecnicoPerDomanda, eseguiCalcolo, aggiornaScadenze, dataDaTesto, docInCorso, aggiorna, pillNuovi, NON_DOC, promptQuale, titoloDoc, prodotti, checklistDoc, swPrompt, luogoFresco, haPunto, aggiornaLuogo, programmaUfficio, trovaSullaMappa, catastaliDaTesto, tagliaImparare, normeCitate, normeLocale, notifica, estraiObiettivo, funzionarioPresto, serveParere, catturaVerifiche, h24ChatPresa, cacheGet, cachePut, istrCorso, leggi: (...a) => leggi(...a), vocAuto: (...a) => vocAuto(...a), zitto: (...a) => zitto(...a), vaiUltimo: (...a) => vaiUltimo(...a), aggiornaBarra: (...a) => aggiornaBarra(...a), annota: (...a) => annota(...a), giaImparata: (...a) => giaImparata(...a), mostraIngresso: (...a) => mostraIngresso(...a), nomeFig: (...a) => nomeFig(...a), rispostaColloquio: (...a) => rispostaColloquio(...a), get ISTR_CLIENTE() { return ISTR_CLIENTE; }, titolaPratica: (...a) => titolaPratica(...a), stratiPratica: (...a) => stratiPratica(...a), ricordaRichiesta: (...a) => ricordaRichiesta(...a) });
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
  // v431+: Lettore a voce e voce dell'Assistente (lettura ad alta voce, Piper, voce del telefono) → docs/ass-voce.js
  const { L, segna, lettoreInAlto, leggi, parlaVoce, ascoltaDa, notaVocale, inCoda, vocAuto, sorveglia, svelaTutto, avanti, lettoreAttivo, pausaLettura, riprendiLettura, saltaFrase, zitto, parlando, controllaUscita, pannelloVoce } = window.AssVoce({ FIGURE, get, put, A, salvaLista, msgsDi, pratica, compila, aggiorna, eDoc, V, VI, GVOCI, pulisciVoce, voceIt, audioGemini, nomeFig: (...a) => nomeFig(...a) });
  // v431+: Barra messaggi, verbalizzante, nuove competenze, salvataggio di riserva, faldone che si legge → docs/ass-barra-chat.js
  const { vaiUltimo, pillLibere, barraMsg, aggiornaBarra, detta, estraiDati, annota, maschera, giaImparata, competenze, richiestaClaude, appreseDi, archiviaImp, rimettiImp, studiaTutto, renderImparare, ingressoAuto, quandoLibero, mostraIngresso, rispondiIngresso, nomeFig, sintesiCaso, apriColloquio, intervistaModello, rispostaColloquio, normN, ISTR_CLIENTE, titolaPratica, finoStrati, stratiPratica, cercaStoria, ricordaRichiesta, accogli, nuovoClienteVoce, chiudiRiunione, leggiFaldoneUno } = window.AssBarraChat({ FIGURE, STOP, get, put, A, haIA, nuovoId, PR, salvaLista, msgsDi, pratica, docsDi, addDoc, caricaDocs, CL, salvaClienti, cliente, dataB, passo, rispondi, jsonDa, MOD, datiMod, completezza, smista, sceltaTecnicoIA, aggiorna, pillNuovi, catDa, studioQuotidiano, pannelloStudio, titoloAnon, correggiDettatura, ymd, problema, invia, puoFig, V, L, lettoreInAlto, leggi, vocAuto, lettoreAttivo, zitto, parlando, salvaCampo: (...a) => salvaCampo(...a) });
  // ---------- ATTREZZI DI CANTIERE (modulo attrezzi.js) ----------
  const { schemaPdf, schemaNelFaldone, apriSegna, chiudiSegna, difettiFoto, schemaSVG, aggiungiFotoSopr, apriFirma, calcolaRilievo, caricaPdfjs, caricaTesseract, chiudiFirma, consegnaDocx, creaDocx, exifInfo, intestaDocx, leggiDocumento, leggiPDF, micT, ocrBlob, parseRilievo, posizioneTelefono, prepOCR, renderAttrezzi, righeRilievo, rimpicciolisci, salvaCampo, salvaOCR, testoPDF, tiffInfo, totRilievo, verbaleInBella, verbaleSopralluogo, zipStore, sopr, urlDoc, f2r, CATN } = window.creaAttrezzi({ A, V, $, esc, pratica, cliente, salvaLista, salvaListaPresto, aggiorna, addDoc, caricaDocs, nuovoId, estraiDati, annota, rispondi, compila });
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
  // v441 PDF impaginato (PDFKit, pdf-doc.js): gli stessi blocchi del Word, con carta intestata e «Pagina X di Y»
  async function scaricaPdfDoc(testo, titolo) {
    const p = pratica(A.aperta) || { titolo: "documento" };
    try { const blob = await window.PdfDoc.crea(mdBlocchi(testo), { titolo: titolo || p.titolo }); window.PdfDoc.scarica(blob, `${nomeFile(titolo || p.titolo)} - ${new Date().toISOString().slice(0, 10)}.pdf`); window.__ultimoPdf = blob; }
    catch (e) { A.errore = window.Italiano ? window.Italiano.traduci(e.message || e) : String(e.message || e); aggiorna(); }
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
    if (e.target.id === "ass-cerca-st") { if (!A.cerca) A._tuttiDocs = null; A.cerca = e.target.value; A.cercaTutti = null; clearTimeout(A._tc); A._tc = setTimeout(() => { aggiorna(); const i = $("#ass-cerca-st"); if (i) { i.focus(); const L = i.value.length; i.setSelectionRange(L, L); } }, 250); return; }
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
    const opc = t.closest("[data-ass-oppchiedi]"); if (opc) { const [pid, nid] = opc.dataset.assOppchiedi.split("|"), p = pratica(pid), n = (state.news || []).find((x) => x.id === nid); if (p && n) { p.opp = p.opp || {}; p.opp.giorni = {}; p.opp.no = (p.opp.no || []).filter((z) => z !== nid); A.aperta = pid; A.ptab = "chat"; avvisoNovita(pid, [{ n, com: [], sc: 9 }]); aggiorna(); return; } }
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
    if (t.closest("[data-ass-schemapdf]")) { schemaPdf().catch((e) => { A.errore = window.Italiano ? window.Italiano.traduci(e.message || e) : String(e.message || e); aggiorna(); }); return; }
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
    if (t.closest("[data-ass-nuovariu]")) { A.nuovaRiu = true; A.nuova = false; aggiorna(); const i = $("#ass-riu-testo"); if (i) i.focus(); return; }
    if (t.closest("[data-ass-riuann]")) { A.nuovaRiu = false; aggiorna(); return; }
    if (t.closest("[data-ass-riuparti]")) {
      const tx = (($("#ass-riu-testo") || {}).value || "").trim(); if (!tx) { A.errore = "Scrivi prima il problema da discutere in riunione."; aggiorna(); return; }
      const p = { id: nuovoId(), fig: A.fig, team: [], titolo: ("Riunione: " + tx).slice(0, 80), note: "", stato: "aperta", creata: Date.now(), agg: Date.now(), n: 0, ult: "" };
      PR.push(p); salvaLista(); A.nuovaRiu = false; A.ptab = "chat"; A.aperta = p.id; A.bozza = ""; A.errore = ""; A.filtro = "aperta"; aggiorna(); window.scrollTo(0, 0); riunione(tx); return;
    }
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
    const pdd = t.closest("[data-ass-pdfdoc]");
    if (pdd) { const m = msgs()[+pdd.dataset.assPdfdoc]; if (m) scaricaPdfDoc(compila(m.t, A.aperta, m.mid), eDoc(m) ? titoloDoc(m).replace(/^\S+\s/, "") : ""); return; }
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
      [K.wurl, K.wkey, K.wmod, K.kkey, K.rkey, K.nkey, K.lkey, K.okey, K.gkey, K.skey, K.ckey, K.zkey, K.tkey, K.jkey, K.xkey, K.fkey, K.pokey, K.clkey, K.vakey].forEach((k) => localStorage.removeItem(k)); if (!haIA()) A.impost = true; aggiorna(); return;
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
