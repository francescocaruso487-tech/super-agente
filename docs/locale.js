// 🧠 IA sul telefono (transformers.js, gratis, anche offline):
//  - abbinamenti: un modello piccolo (multilingual-e5-small) capisce quali novità toccano quali pratiche;
//  - risposte brevi offline: un piccolo modello (Qwen2.5 0.5B) quando Gemini non è raggiungibile;
//  - v200 IA VERA SUL TELEFONO: web-llm (MLC AI, Apache 2.0) fa girare Qwen 3.5 da 4 miliardi (8 volte più grande) sulla scheda
//    grafica del telefono (WebGPU). Si scarica una volta (~3 GB), poi risponde senza rete e senza limiti di richieste.
(function () {
  "use strict";
  const M = {
    emb: { id: "Xenova/multilingual-e5-small", nome: "Abbinamenti novità ↔ pratiche (~120 MB)", task: "feature-extraction", dtype: "q8" },
    chat: { id: "onnx-community/Qwen2.5-0.5B-Instruct", nome: "Risposte brevi offline (~500 MB)", task: "text-generation", dtype: "q4" },
  };
  // modello grande con web-llm: Qwen 3.5 4B (S25 Ultra) o 2B se il telefono ha poca memoria grafica
  M.grande = { id: "Qwen3.5-4B-q4f16_1-MLC", piccolo: "Qwen3.5-2B-q4f16_1-MLC", nome: "IA vera sul telefono: Qwen 3.5 4B (~3 GB)", webgpu: true };
  // 📚 v229 catalogo dei modelli (idea ChatGPT «famiglia di specialisti» + benchmark sul S25 Ultra): tutti già previsti da web-llm 0.2.89,
  // si scaricano da Hugging Face solo quando li scegli e restano nel telefono (c'è spazio: 1 TB). mb = memoria grafica che serve.
  const CAT = [
    { id: "Qwen3.5-4B-q4f16_1-MLC", nome: "Qwen 3.5 4B", mb: 3868, nota: "Consigliato: il miglior equilibrio tra qualità e velocità in italiano." },
    { id: "gemma-4-E2B-it-q4f16_1-MLC", nome: "Gemma 4 E2B (Google)", mb: 3387, nota: "Il modello per telefoni di Google, buono in italiano." },
    { id: "Phi-4-mini-instruct-q4f16_1-MLC", nome: "Phi-4 mini (Microsoft)", mb: 3438, nota: "Bravo nei ragionamenti e nei calcoli; italiano un po' rigido." },
    { id: "Ministral-3-3B-Instruct-2512-BF16-q4f16_1-MLC", nome: "Ministral 3 3B (Mistral)", mb: 2864, nota: "Europeo, scrive bene in italiano." },
    { id: "Llama-3.2-3B-Instruct-q4f16_1-MLC", nome: "Llama 3.2 3B (Meta)", mb: 2264, nota: "Veloce, ma meno preciso sulle norme italiane." },
    { id: "SmolLM3-3B-q4f16_1-MLC", nome: "SmolLM3 3B", mb: 2053, nota: "Leggero e veloce." },
    { id: "Qwen3.5-2B-q4f16_1-MLC", nome: "Qwen 3.5 2B", mb: 2245, nota: "Più veloce, un po' meno preciso: per batteria scarica." },
    { id: "Qwen3.5-9B-q4f16_1-MLC", nome: "Qwen 3.5 9B (avanzato)", mb: 6433, nota: "Il più bravo, ma chiede 6,4 GB: può essere lento o bloccarsi. Provalo con la prova di velocità." },
    // 🔓 v298 modelli SENZA FILTRI (formato GGUF, motore wllama = llama.cpp nel browser): scelta di Francesco il 12/12. Scarico SOLO su richiesta da Hugging Face,
    // poi restano sul telefono e girano senza rete; niente esce dal telefono. Il file giusto (Q4_K_M) lo sceglie il motore. Più lenti dei modelli sopra.
    { id: "gguf:mradermacher/SmolLM2-1.7B-Instruct-abliterated-GGUF", nome: "🔓 SmolLM2 1.7B senza filtri", mb: 1100, sf: true, repo: "mradermacher/SmolLM2-1.7B-Instruct-abliterated-GGUF", nota: "Senza filtri, leggero (circa 1,1 GB). Italiano discreto, errori più frequenti: serve sempre il controllo." },
    { id: "gguf:bartowski/gemma-2-2b-it-abliterated-GGUF", nome: "🔓 Gemma 2 2B senza filtri", mb: 1700, sf: true, repo: "bartowski/gemma-2-2b-it-abliterated-GGUF", nota: "Senza filtri, il più bravo in italiano dei tre (circa 1,7 GB)." },
    { id: "gguf:mradermacher/Qwen2.5-1.5B-Instruct-abliterated-GGUF", nome: "🔓 Qwen 2.5 1.5B senza filtri", mb: 1100, sf: true, repo: "mradermacher/Qwen2.5-1.5B-Instruct-abliterated-GGUF", nota: "Senza filtri, piccolo e veloce (circa 1,1 GB)." },
  ];
  M.cat = CAT;
  const eSF = (id) => /^gguf:/.test(String(id || ""));
  // ✨ v310: Gemini Nano di Android (AICore, plugin nativo del guscio): niente da scaricare da noi, lo gestisce Android; tutto resta sul telefono
  const eNano = (id) => id === "nano:aicore";
  async function preparaNano(onStato) {
    const Pn = window.NativoApk && window.NativoApk.plugin("GeminiNano"); if (!Pn) throw new Error("Gemini Nano c'è solo nell'app Android (APK)");
    let st = (await Pn.stato()).stato;
    if (st === "da_scaricare" || st === "in_scarico") {
      const h = await Pn.addListener("scarico", (e) => { stato.grande = e.totale && e.scaricati == null ? "Scarico… 0%" : "Scarico… " + Math.round((e.scaricati || 0) / 1048576) + " MB"; onStato && onStato(stato.grande); });
      try { await Pn.scarica(); } finally { try { h.remove(); } catch (x) { /* ok */ } }
      st = (await Pn.stato()).stato;
    }
    if (st !== "disponibile") throw new Error("Gemini Nano non è disponibile su questo telefono (" + st + ")");
    ls("loc_nano_ok", "1");
    const testo = (m) => (m || []).map((x) => (x.role === "system" ? "Istruzioni: " : x.role === "assistant" ? "Risposta precedente: " : "") + String(x.content || "")).join("\n\n").slice(-9000);
    const eng = { _nano: true, unload: () => {}, chat: { completions: { create: async (o) => {
      const r = await Pn.genera({ prompt: testo(o.messages) }), t = String(r.testo || "");
      if (!o.stream) return { choices: [{ message: { role: "assistant", content: t } }] };
      return (async function* () { yield { choices: [{ delta: { content: t } }] }; })();
    } } } };
    ls("loc_grande_mod", "nano:aicore"); CARICATO = "nano:aicore"; return eng;
  }
  const GOK = "loc_gguf_ok";
  const gok = () => { try { return JSON.parse(ls(GOK) || "[]") || []; } catch (e) { return []; } };
  const scelto = () => { const v = ls("loc_scelto"); return CAT.some((x) => x.id === v) ? v : ""; };
  const nomeMod = (id) => (CAT.find((x) => x.id === id) || {}).nome || String(id || "").replace(/-q4f.*$/, "");
  const P = {}, C = {}, stato = {};
  const haWebGPU = () => !!(navigator.gpu && window.DecompressionStream);
  let WL = null, FORZ = "", CARICATO = "";
  function libWebLLM() {
    if (!WL) WL = (async () => {
      const r = await fetch(new URL("vendor/webllm/web-llm.min.js.gz", location.href)); if (!r.ok) throw new Error("libreria web-llm non trovata");
      const u = URL.createObjectURL(new Blob([await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).text()], { type: "text/javascript" }));
      try { return await import(u); } finally { setTimeout(() => URL.revokeObjectURL(u), 60000); }
    })().catch((e) => { WL = null; throw e; });
    return WL;
  }
  // motore dei modelli GGUF: wllama (llama.cpp in WebAssembly, con WebGPU dove c'è). Stessa «presa» di web-llm: chat.completions.create e unload.
  let WLL = null, CTX_GGUF = 3072;
  function libWllama() { if (!WLL) WLL = import(new URL("vendor/wllama/index.min.js", location.href).href).catch((e) => { WLL = null; throw e; }); return WLL; }
  async function preparaGguf(id, onStato) {
    const x = CAT.find((y) => y.id === id); if (!x || !x.repo) throw new Error("modello sconosciuto");
    const { Wllama } = await libWllama(), nuovo = () => new Wllama({ default: new URL("vendor/wllama/wllama.wasm", location.href).href });
    let wl = nuovo();
    // v393: se il file è già nella memoria dell'app si carica da lì SENZA chiedere nulla a Hugging Face (prima loadModelFromHF cercava l'elenco dei file online: senza rete il modello non partiva mai)
    const cercaUrl = async () => { try { const rp = x.repo.toLowerCase(); for (const k of await wl.cacheManager.list()) { const u = String((k.metadata || {}).originalURL || ""); if (u.toLowerCase().includes("/" + rp + "/") && /\.gguf/i.test(u) && /q4_k_m/i.test(u)) return u; } } catch (e) { /* niente in cache */ } return ""; };
    const prog = ({ loaded, total }) => { stato.grande = total && loaded < total ? `Scarico… ${Math.round((loaded / total) * 100)}%` : "Avvio…"; onStato && onStato(stato.grande); };
    // v394: «errore abort» = il motore WebAssembly si è fermato (memoria finita): con 4096 parole di contesto un modello da 2 miliardi chiede troppa memoria al telefono.
    // Si parte con 2048 e, se il motore si ferma, si ricrea con 1024 (un motore fermato non si può riusare).
    let ultimo = null;
    for (const ctx of [3072, 2048, 1024]) {
      try { const u = await cercaUrl(); if (u) await wl.loadModelFromUrl(u, { n_ctx: ctx, progressCallback: prog }); else await wl.loadModelFromHF({ repo: x.repo, quant: "Q4_K_M" }, { n_ctx: ctx, progressCallback: prog }); CTX_GGUF = ctx; ultimo = null; break; }
      catch (e) { ultimo = e; try { await wl.exit(); } catch (x2) { /* già fermo */ } wl = nuovo(); if (!/abort|memory|RuntimeError|exit\(/i.test(String((e && e.message) || e) + (e && e.name))) break; }
    }
    if (ultimo) throw new Error("motore fermato (memoria del telefono?): " + String(ultimo.message || ultimo).slice(0, 160));
    const ok = gok(); if (!ok.includes(id)) { ok.push(id); ls(GOK, JSON.stringify(ok)); }
    const eng = { _gguf: true, unload: () => wl.exit(), chat: { completions: { create: async (o) => {
      const par = { messages: o.messages, max_tokens: o.max_tokens || 700, temperature: o.temperature == null ? 0.4 : o.temperature, top_k: 40, top_p: 0.9, repeat_penalty: 1.15 }; // v396: la ripetizione della stessa parola («controvers controvers…») si frena con la penalità
      if (!o.stream) return wl.createChatCompletion(par);
      const it = await wl.createChatCompletion({ ...par, stream: true });
      return (async function* () { for await (const c of it) yield c; })();
    } } } };
    ls("loc_grande_mod", id); CARICATO = id; return eng;
  }
  // v420: tetto di spazio per i modelli sul telefono (0 = nessun tetto). Un modello già scaricato non conta come «nuovo».
  const tettoGB = () => +ls("loc_tetto_gb") || 0;
  async function controllaTetto(id) {
    const t = tettoGB(); if (!t) return; const x = CAT.find((y) => y.id === id) || {}; if (!x.mb || x.nano) return;
    const dentro = await inMemoria(); if (dentro[id]) return;
    const usati = CAT.reduce((n, y) => n + (dentro[y.id] && !y.nano ? y.mb || 0 : 0), 0);
    if (usati + x.mb > t * 1024) throw new Error(`il tetto di spazio (${t} GB) non basta: i modelli sul telefono occupano già ${(usati / 1024).toFixed(1)} GB e questo ne chiede ${(x.mb / 1024).toFixed(1)}. Alza il tetto o togli un modello nel Gestore IA.`);
  }
  async function preparaGrande(onStato) {
    await controllaTetto(FORZ || scelto());
    { const ids = FORZ || scelto(); if (eSF(ids)) { const e = await preparaGguf(ids, onStato); return e; } }
    { const ids = FORZ || scelto(); if (eNano(ids)) return preparaNano(onStato); }
    if (!haWebGPU()) throw new Error("questo browser non ha WebGPU (serve Chrome aggiornato)");
    { const id0 = FORZ || scelto(), x0 = CAT.find((y) => y.id === id0) || {}, ram = (navigator.deviceMemory || 4) * 1024; if (x0.mb && x0.mb > ram * 0.55) throw new Error("memoria del telefono insufficiente per " + (x0.nome || id0) + " (serve più RAM): scegli un modello più piccolo"); }
    const W = await libWebLLM(), ad = await navigator.gpu.requestAdapter().catch(() => null); if (!ad) throw new Error("la scheda grafica del telefono non è disponibile per il browser");
    const poca = (ad.limits && ad.limits.maxBufferSize < 1024 * 1024 * 1024) || ls("loc_grande_mod") === M.grande.piccolo;
    const id = FORZ || scelto() || (poca ? M.grande.piccolo : M.grande.id);
    const eng = await W.CreateMLCEngine(id, { initProgressCallback: (x) => { const pc = Math.round((x.progress || 0) * 100); stato.grande = pc < 100 ? `Scarico… ${pc}%` : "Avvio…"; onStato && onStato(stato.grande); } });
    ls("loc_grande_mod", id); CARICATO = id; return eng;
  }
  const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {} };
  async function prepara(chi, onStato) {
    if (P[chi]) return P[chi];
    if (C[chi]) return C[chi];
    C[chi] = (async () => {
      stato[chi] = "Avvio…"; onStato && onStato(stato[chi]);
      if (chi === "grande") { const e = await preparaGrande(onStato); P[chi] = e; ls("loc_" + chi, "1"); stato[chi] = "✅ Pronta, anche offline e senza limiti"; onStato && onStato(stato[chi]); return e; }
      const T = await window.Whisper._libreria(), base = new URL("vendor/transformers/", location.href).href;
      T.env.allowLocalModels = false;
      T.env.backends.onnx.wasm.wasmPaths = { mjs: base + "ort-wasm-simd-threaded.jsep.mjs", wasm: base + "ort-wasm-simd-threaded.jsep.wasm" };
      T.env.backends.onnx.wasm.numThreads = 1; T.env.backends.onnx.wasm.proxy = false;
      const f = {};
      const p = await T.pipeline(M[chi].task, M[chi].id, { dtype: M[chi].dtype, device: "wasm", progress_callback: (x) => {
        if (x && x.status === "progress" && x.file) { f[x.file] = [x.loaded || 0, x.total || 0]; const v = Object.values(f), l = v.reduce((a, b) => a + b[0], 0), t = v.reduce((a, b) => a + b[1], 0); stato[chi] = `Scarico… ${t ? Math.round((l / t) * 100) : 0}%`; onStato && onStato(stato[chi]); }
      } });
      P[chi] = p; ls("loc_" + chi, "1"); stato[chi] = "✅ Pronto, anche offline"; onStato && onStato(stato[chi]); return p;
    })().catch((e) => { C[chi] = null; stato[chi] = "⚠️ " + (window.Italiano ? Italiano.traduci(String(e && e.message ? e.message : e)) : String(e && e.message ? e.message : e)); onStato && onStato(stato[chi]); throw e; });
    return C[chi];
  }
  const attivo = (chi) => ls("loc_" + chi) === "1";
  // vettori di significato (normalizzati) con memoria
  const VC = new Map();
  async function vettori(testi, tipo) {
    const p = await prepara("emb"), out = [], mancano = [];
    testi.forEach((t, i) => { const k = tipo + ":" + t.slice(0, 400); if (VC.has(k)) out[i] = VC.get(k); else mancano.push(i); });
    for (let j = 0; j < mancano.length; j += 4) { await respira(); tocca();
      const gr = mancano.slice(j, j + 4), r = await p(gr.map((i) => (tipo === "q" ? "query: " : "passage: ") + testi[i].slice(0, 400)), { pooling: "mean", normalize: true });
      const L = r.tolist(); gr.forEach((i, k) => { out[i] = L[k]; VC.set(tipo + ":" + testi[i].slice(0, 400), L[k]); });
    }
    return out;
  }
  // 📚 v230 biblioteca: vettori senza memoria (i pezzi dei PDF sono migliaia: si salvano nel telefono, non qui)
  async function vettoriBiblio(testi, tipo) {
    const p = await prepara("emb"), out = [];
    for (let j = 0; j < testi.length; j += 4) { await respira(); tocca(); const r = await p(testi.slice(j, j + 4).map((t) => (tipo === "q" ? "query: " : "passage: ") + String(t).slice(0, 1200)), { pooling: "mean", normalize: true }); out.push(...r.tolist()); }
    return out;
  }
  const cos = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
  // somiglianza tra il testo di una pratica e una lista di notizie: { idNotizia: 0..1 }
  const SIM = {};
  async function abbina(chiave, testo, notizie) {
    const [q] = await vettori([testo], "q"), V = await vettori(notizie.map((n) => n.titolo + ". " + (n.sintesi || "")), "p");
    const r = {}; notizie.forEach((n, i) => { r[n.id] = cos(q, V[i]); }); SIM[chiave] = r; return r;
  }
  // v293: «A valid external Instance reference no longer exists» = il motore (WebAssembly) è stato liberato mentre un lavoro era ancora in corso
  // (cambio di modello della staffetta, memoria grafica persa): si butta il riferimento vecchio e al prossimo uso il modello si ricarica da solo
  const RE_ISTANZA = /external Instance reference|Instance reference no longer|Model not loaded|MLCEngine\.reload|not loaded before/i;
  function dimenticaMotore() { P.grande = null; C.grande = null; stato.grande = ""; CARICATO = ""; }
  window.addEventListener("unhandledrejection", (e) => { const m = String((e.reason && e.reason.message) || e.reason || ""); if (RE_ISTANZA.test(m)) { dimenticaMotore(); e.preventDefault(); } });
  // v298: risposta di un modello senza filtri = bozza non verificata: l'avvertenza la scrive l'APP, non il modello
  const AVV_SF = "\n\n⚠️ _Modello senza filtri sul telefono: non ha verificato niente. Norme, importi e scadenze vanno controllati (verifica online o dal tecnico) prima di usarli._";
  // v378 REGOLE DEI MODELLI LOCALI (Francesco 13/12): un modello alla volta in memoria; se non risponde entro il tempo limite si passa al successivo (e si dice);
  // dopo 10 minuti senza uso si libera la memoria (il file resta sul telefono); «Ferma» interrompe subito; i vettori si calcolano a piccoli pezzi per non bloccare lo schermo
  let USO = Date.now(), FERMA = false; const tocca = () => { USO = Date.now(); };
  const LIM_MS = () => (CARICATO && eSF(CARICATO) ? 150000 : 60000);
  let SALTATI = [];
  function conLimite(eng, prom) {
    let tm; const ms = LIM_MS(), id = CARICATO;
    return Promise.race([prom, new Promise((_, no) => { tm = setInterval(() => { if (FERMA) { clearInterval(tm); no(new Error("FERMATO")); } }, 300); setTimeout(() => { clearInterval(tm); try { eng.interruptGenerate && eng.interruptGenerate(); } catch (x) { /* ok */ } SALTATI.push({ id, motivo: "non ha risposto entro " + Math.round(ms / 1000) + " secondi" }); no(new Error("TEMPO_MODELLO")); }, ms); })]).finally(() => { clearInterval(tm); tocca(); });
  }
  function ferma() { FERMA = true; try { const e = P.grande; e && e.interruptGenerate && e.interruptGenerate(); } catch (x) { /* ok */ } setTimeout(() => { FERMA = false; }, 1500); }
  const respira = () => new Promise((r) => setTimeout(r, 25));
  async function scaricaInattivi() {
    if (Date.now() - USO < 10 * 60000 || window._locBusy || window._motFisso) return;
    if (P.grande && !C.pendente) { const e = P.grande; P.grande = null; C.grande = null; stato.grande = ""; CARICATO = ""; try { e.unload && await e.unload(); } catch (x) { /* già libero */ } }
    if (P.emb) { const p = P.emb; P.emb = null; C.emb = null; try { p.dispose && await p.dispose(); } catch (x) { /* ok */ } }
  }
  setInterval(() => { scaricaInattivi().catch(() => {}); }, 2 * 60000);
  function memoriaCaricata() { const n = [], v = (id) => { const x = CAT.find((y) => y.id === id) || {}; return x.mb || 0; }; let mb = 0; if (P.grande && CARICATO) { n.push(CARICATO); mb += v(CARICATO); } if (P.emb) { n.push("significato"); mb += 150; } if (P.chat) { n.push("chat leggera"); mb += 300; } return { n, mb }; }
  async function genera(domanda, sistema) {
    if (attivo("grande") && (haWebGPU() || eNano(scelto()) || eSF(scelto()))) { // v393: i modelli senza filtri girano sul processore, non serve la scheda grafica
      try {
        try { await instrada(domanda); } catch (x) { /* la staffetta non deve mai impedire la risposta */ }
        let e = await prepara("grande"); tocca();
        const args = { messages: [{ role: "system", content: (sistema || "Sei un tecnico di uno studio italiano.") + " Rispondi in italiano semplice e concreto. Se non sei sicuro dillo chiaramente: non inventare norme, articoli o numeri." }, { role: "user", content: domanda.slice(0, eSF(CARICATO) ? Math.max(600, (CTX_GGUF - 900) * 3) : 6000) }], max_tokens: eSF(CARICATO) ? 600 : 900, temperature: 0.3, extra_body: { enable_thinking: false } };
        let r; // v380: se il motore era stato scaricato dalla memoria («Model not loaded»), si butta e si ricarica una volta da solo
        try { r = await conLimite(e, e.chat.completions.create(args)); }
        catch (e1) { if (!RE_ISTANZA.test(String((e1 && e1.message) || e1)) && !(eSF(CARICATO) && /abort/i.test(String((e1 && e1.message) || e1) + (e1 && e1.name)))) throw e1; dimenticaMotore(); e = await prepara("grande"); tocca(); r = await conLimite(e, e.chat.completions.create(args)); }
        const t = String((((r.choices || [])[0] || {}).message || {}).content || "").replace(/<think>[\s\S]*?<\/think>/g, "").trim(); if (t) return eSF(CARICATO) ? t + AVV_SF : t;
      } catch (e) { if (RE_ISTANZA.test(String((e && e.message) || e))) dimenticaMotore(); if (!attivo("chat")) throw e; }
    }
    const p = await prepara("chat");
    const msg = [{ role: "system", content: (sistema || "Sei un assistente di uno studio tecnico italiano.") + " Rispondi in italiano, in modo breve. Se non sei sicuro dillo chiaramente: non inventare norme o numeri." }, { role: "user", content: domanda.slice(0, 3000) }];
    const o = await p(msg, { max_new_tokens: 350, do_sample: false });
    const g = o && o[0] && o[0].generated_text; return String(Array.isArray(g) ? (g[g.length - 1] || {}).content || "" : g || "").trim();
  }
  // 🔁 v234 STAFFETTA tra i modelli (scelta di Francesco l'11/12): un modello per volta nella memoria (12 GB: due grandi insieme no), ma ognuno al suo
  // mestiere. Si usano SOLO i modelli già scaricati (mai download di nascosto) e la scelta fatta a mano in «Usa» resta il modello di base.
  // Veloce = quello che c'è già in memoria (non si cambia per una domanda breve); il 9B solo col telefono in carica.
  const RUOLI = [
    { k: "difficile", nome: "Casi difficili", id: "Qwen3.5-9B-q4f16_1-MLC", cosa: "pareri, sanatorie, vincoli, testi lunghi (solo col telefono in carica)" },
    { k: "scrivere", nome: "Scrivere", id: "Ministral-3-3B-Instruct-2512-BF16-q4f16_1-MLC", cosa: "bozze, lettere, email, relazioni, riassunti" },
    { k: "calcoli", nome: "Conti e ragionamenti", id: "Phi-4-mini-instruct-q4f16_1-MLC", cosa: "preventivi, stime, superfici, percentuali" },
    { k: "veloce", nome: "Risposte rapide", id: "gemma-4-E2B-it-q4f16_1-MLC", cosa: "domande brevi: usa quello già pronto, senza cambiare" },
    { k: "generale", nome: "Tutto il resto", id: "", cosa: "il modello che hai scelto con «Usa» (di base Qwen 3.5 4B)" },
  ];
  function ruolo(d) {
    const t = String(d || "").toLowerCase();
    if (t.length > 900 || /interpret|parere|conformit|difformit|sanatori|abus|contenzios|ricors|vincol|sismic|accertamento di conformit/.test(t)) return "difficile";
    if (/\bscriv|bozza|lettera|e-?mail|\bmail\b|relazione|comunicazione|riassum|rispondi al cliente/.test(t)) return "scrivere";
    if (/calcol|quanto cost|preventiv|\bstima|computo|\bmq\b|€|percentual|superficie|volume|\d\s*[x×*]\s*\d/.test(t)) return "calcoli";
    if (t.length < 160) return "veloce";
    return "generale";
  }
  const staffAttiva = () => ls("loc_staff") !== "0";
  let ULT = null, MC = { t: 0, v: {} };
  async function cambia(id) {
    if (CARICATO === id && P.grande) return;
    if (C.grande) { try { await C.grande; } catch (x) { /* se non partiva, si riparte */ } }
    const e = P.grande; P.grande = null; C.grande = null; stato.grande = ""; CARICATO = "";
    if (e && e.unload) { try { await e.unload(); } catch (x) { /* già libero */ } }
    FORZ = id;
  }
  async function instrada(domanda) {
    if (window._motFisso || !staffAttiva() || !haWebGPU() || eSF(ls("loc_scelto")) || eNano(ls("loc_scelto"))) return; // il modello senza filtri scelto a mano non viene cambiato dalla staffetta
    const k = ruolo(domanda), R = RUOLI.find((x) => x.k === k), base = ls("loc_grande_mod") || scelto() || M.grande.id;
    if (Date.now() - MC.t > 60000) { MC = { t: Date.now(), v: await inMemoria() }; }
    let id = R.id || base;
    if (k === "difficile" && !(await batteria() || {}).carica) id = base; // il 9B scalda e consuma: solo in carica
    if (k === "veloce") id = CARICATO && P.grande ? CARICATO : base;
    if (attiviLeggi() && !eAttivo(id)) id = eAttivo(base) ? base : (attivi().find((x) => MC.v[x]) || base); // solo tra i modelli ATTIVI
    if (!MC.v[id]) id = MC.v[base] || CARICATO === base ? base : id; // modello non scaricato: ripiego sul modello di base, mai download di nascosto
    if (!MC.v[id] && id !== CARICATO) return;
    ULT = { ruolo: k, id, d: Date.now() };
    if (id !== CARICATO || !P.grande) await cambia(id);
  }
  // ✅ v371 MODELLI ATTIVI (scelta di Francesco 13/12): i modelli si SCARICANO, si ELIMINANO, si AGGIORNANO e si ATTIVANO: più modelli attivi insieme,
  // l'app sceglie quello giusto per ogni compito (criteri visibili in «IA sul telefono»). «Preferito» = quello per «tutto il resto».
  const attiviLeggi = () => { try { const a = JSON.parse(ls("loc_attivi") || "null"); return Array.isArray(a) ? a : null; } catch (e) { return null; } };
  if (!ls("loc_att_v379")) { ls("loc_att_v379", "1"); ls("loc_attivi", "[]"); } // v379: per sicurezza nessun modello è attivo finché non lo accendi tu, uno alla volta
  const attivi = () => { const a = attiviLeggi(); if (a) return a.filter((id) => CAT.some((x) => x.id === id)); return []; }; // di partenza TUTTI i modelli scaricati sono attivi (Francesco li vuole usare tutti)
  const eAttivo = (id) => attivi().includes(id);
  function attiva(id, on) { const a = attivi().filter((x) => x !== id); if (on) a.push(id); ls("loc_attivi", JSON.stringify(a)); try { document.dispatchEvent(new CustomEvent("ia-cambiata")); } catch (x) { /* ok */ } }
  const versNuova = (id) => { const x = CAT.find((y) => y.id === id) || {}, k = "loc_ver_" + id, v = +(ls(k) || 0); if (!v) { ls(k, String(x.v || 1)); return false; } return (x.v || 1) > v; };
  const segnaVersione = (id) => ls("loc_ver_" + id, String((CAT.find((y) => y.id === id) || {}).v || 1));
  const ORD_SF = { difficile: "gemma", scrivere: "gemma", calcoli: "qwen", veloce: "smollm", generale: "gemma" };
  // modelli pronti per una modalità: «locale» = non senza filtri, «libero» = senza filtri. Solo scaricati e attivi (mai download di nascosto).
  async function candidati(modo) {
    const dentro = await inMemoria(), sf = modo === "libero", ordine = attivi();
    return ordine.filter((id) => dentro[id] && eSF(id) === sf && (eSF(id) || eNano(id) || haWebGPU()));
  }
  // criterio: ruolo della domanda → modello preferito per quel ruolo tra gli attivi; il modello grosso solo col telefono in carica; altrimenti il Preferito, poi l'ordine dei più veloci
  async function sceltaPerCompito(domanda, modo) {
    const C = await candidati(modo); if (!C.length) return [];
    const k = ruolo(domanda), R = RUOLI.find((x) => x.k === k) || {}, base = ls("loc_grande_mod") || scelto() || "", B = banco();
    let pref = "";
    if (modo === "libero") pref = C.find((id) => (id.toLowerCase().includes(ORD_SF[k] || "gemma"))) || "";
    else { pref = R.id && C.includes(R.id) ? R.id : ""; if (k === "veloce" && CARICATO && C.includes(CARICATO)) pref = CARICATO; if (k === "difficile" && pref && !((await batteria()) || {}).carica) pref = ""; }
    const veloci = C.slice().sort((a, b) => ((B[b] || {}).tps || 0) - ((B[a] || {}).tps || 0));
    const ord = [pref, C.includes(base) ? base : "", ...veloci].filter(Boolean); return [...new Set(ord)].map((id) => ({ id, ruolo: k }));
  }
  // risposta con modello locale per la modalità: prova i modelli nell'ordine dei criteri, ripiega sul successivo; null se nessuno è pronto
  async function generaModo(domanda, sistema, modo) {
    const L = await sceltaPerCompito(domanda, modo); window._motFisso = true; SALTATI = []; window._locMotivi = L.length ? [] : ["nessun modello " + (modo === "libero" ? "senza filtri" : "locale") + " è scaricato E acceso: in «IA sul telefono» tocca «Usa» sul modello"];
    try { for (const m of L) { try { if (m.id !== (ls("loc_grande_mod") || "") || !P.grande) await scegli(m.id); ls("loc_grande", "1"); ULT = { ruolo: m.ruolo, id: m.id, d: Date.now() }; const t = await genera(domanda, sistema); if (t) return { testo: t, id: m.id, nome: nomeMod(m.id), ruolo: m.ruolo, saltati: SALTATI.map((x) => nomeMod(x.id) + " (" + x.motivo + ")") }; } catch (e) { const mm = String((e && e.message) || e); if (mm === "FERMATO") return null; SALTATI.push({ id: m.id, motivo: "non è partito: " + mm.slice(0, 160) }); /* prossimo modello */ } } }
    finally { window._motFisso = false; }
    window._locMotivi = SALTATI.map((x) => nomeMod(x.id) + " (" + x.motivo + ")"); // v393: perché nessun modello ha risposto (lo legge la chat)
    return null;
  }
  // 🔁 cambia modello: libera la memoria del vecchio, il nuovo si prepara alla prossima domanda (o subito con «Usa»)
  async function scegli(id) {
    if (!CAT.some((x) => x.id === id)) throw new Error("modello sconosciuto");
    ls("loc_scelto", id); ls("loc_grande_mod", id); FORZ = ""; CARICATO = ""; try { document.dispatchEvent(new CustomEvent("ia-cambiata")); } catch (x) { /* ok */ }
    if (C.grande) { try { await C.grande; } catch (x) {} } // un caricamento in corso finisce prima: poi si libera, mai due modelli insieme nella memoria grafica
    const e = P.grande; P.grande = null; C.grande = null; stato.grande = "";
    if (e && e.unload) { try { await e.unload(); } catch (x) {} }
  }
  // 💾 quali modelli sono già nel telefono (si possono togliere per liberare spazio)
  async function inMemoria() {
    const out = {}; for (const x of CAT) if (x.nano) out[x.id] = ls("loc_nano_ok") === "1"; if (!haWebGPU()) return out;
    for (const x of CAT) if (x.sf) out[x.id] = gok().includes(x.id);
    try { const W = await libWebLLM(); for (const x of CAT.filter((y) => !y.sf && !y.nano)) { try { out[x.id] = !!(await W.hasModelInCache(x.id)); } catch (e) { out[x.id] = false; } } } catch (e) {}
    return out;
  }
  async function elimina(id) {
    if (eNano(id)) { ls("loc_nano_ok", "0"); if (ls("loc_grande_mod") === id) ls("loc_grande", "0"); return; } // Gemini Nano lo gestisce Android: qui si toglie solo la scelta
    const W = eSF(id) ? null : await libWebLLM();
    if (FORZ === id) FORZ = "";
    if (P.grande && (ls("loc_grande_mod") === id)) { try { await P.grande.unload(); } catch (e) {} P.grande = null; C.grande = null; stato.grande = ""; }
    if (eSF(id)) { try { const { Wllama } = await libWllama(), wl = new Wllama({ default: new URL("vendor/wllama/wllama.wasm", location.href).href }), repo = (CAT.find((x) => x.id === id) || {}).repo || "", pezzo = repo.replace("/", "_").toLowerCase(); for (const k of await wl.cacheManager.list()) if (String(k.key).toLowerCase().includes(pezzo) || String(k.key).toLowerCase().includes(repo.split("/")[1].toLowerCase())) await wl.cacheManager.delete(k.key); } catch (e) { /* niente in cache */ } ls(GOK, JSON.stringify(gok().filter((x) => x !== id))); }
    else await W.deleteModelAllInfoInCache(id);
    const B = banco(); delete B[id]; ls("loc_banco", JSON.stringify(B));
    if (ls("loc_grande_mod") === id) ls("loc_grande", "0");
  }
  // ⏱️ prova di velocità sul telefono vero (idea ChatGPT: «benchmark reale sul tuo S25 Ultra prima di scegliere»):
  // misura quanto ci mette a partire, a scrivere la prima parola e quante parole al secondo, con la stessa domanda per tutti.
  const banco = () => { try { return JSON.parse(ls("loc_banco") || "{}") || {}; } catch (e) { return {}; } };
  const DOM_PROVA = "Spiega in 5 righe a un cliente cosa serve per rifare il bagno in un appartamento a Caserta: titolo edilizio, tempi e costi indicativi.";
  async function provaVelocita(id, onStato) {
    if (id && id !== ls("loc_grande_mod")) await scegli(id);
    const t0 = Date.now(), eng = await prepara("grande", onStato), pronto = Date.now();
    onStato && onStato("Scrive…");
    const t1 = Date.now(); let primo = 0, testo = "", usage = null;
    const it = await eng.chat.completions.create({ messages: [{ role: "system", content: "Sei un geometra di uno studio tecnico italiano. Rispondi in italiano." }, { role: "user", content: DOM_PROVA }], max_tokens: 220, temperature: 0.2, stream: true, stream_options: { include_usage: true }, extra_body: { enable_thinking: false } });
    for await (const ch of it) { const d = (((ch.choices || [])[0] || {}).delta || {}).content || ""; if (d && !primo) primo = Date.now(); testo += d; if (ch.usage) usage = ch.usage; }
    const fine = Date.now(), tok = (usage && usage.completion_tokens) || Math.round(testo.split(/\s+/).length * 1.4);
    const r = { avvio: Math.round((pronto - t0) / 100) / 10, primo: Math.round(((primo || fine) - t1) / 100) / 10, tps: Math.round((tok / Math.max(0.1, (fine - (primo || t1)) / 1000)) * 10) / 10, testo: testo.replace(/<think>[\s\S]*?<\/think>/g, "").trim().slice(0, 400), d: Date.now() };
    const B = banco(); B[ls("loc_grande_mod") || id] = r; ls("loc_banco", JSON.stringify(B)); return r;
  }
  // 📦 spazio del telefono: quanto usa l'app e richiesta di tenere i dati «per sempre» (il browser non li cancella se manca spazio)
  async function spazio() {
    const s = navigator.storage || {}, est = s.estimate ? await s.estimate().catch(() => ({})) : {};
    return { usato: est.usage || 0, quota: est.quota || 0, det: est.usageDetails || null, fisso: (s.persisted ? await s.persisted().catch(() => false) : false) || !!(window.NativoApk && window.NativoApk.nativo) };
  }
  // v306: nella WebView dell'APK persist() può non rispondere mai: dopo 4 secondi si decide da soli (nell'APK i dati stanno già nella memoria privata dell'app)
  async function tieni() { const s = navigator.storage || {}, apk = !!(window.NativoApk && window.NativoApk.nativo); let ok = false; if (s.persist) ok = await Promise.race([s.persist().then((v) => !!v, () => false), new Promise((r) => setTimeout(() => r(false), 4000))]); return ok || apk; }
  // 🔋 gestore delle risorse (idea ChatGPT «Device Intelligence Manager»): i lavori pesanti fatti da soli (abbinamenti, IA locale
  // automatica) aspettano se la batteria è sotto il 20% e il telefono non è in carica. Le domande di Francesco partono sempre.
  let BAT = null;
  async function batteria() { try { if (!BAT && navigator.getBattery) BAT = await navigator.getBattery(); } catch (e) {} return BAT ? { livello: Math.round(BAT.level * 100), carica: !!BAT.charging } : null; }
  async function puoLavorare() { const b = await batteria(); return !b || b.carica || b.livello >= 20; }
  // v372/v375: all'avvio si chiede la protezione dello spazio e, SENZA caricare librerie pesanti (prima si caricava web-llm a ogni avvio: poteva far chiudere l'app), si guarda solo se la memoria dei modelli esiste ancora
  setTimeout(async () => { try {
    try { if (navigator.storage && navigator.storage.persist && !(await navigator.storage.persisted())) await tieni(); } catch (e) { /* ok */ }
    const segnati = Object.keys(localStorage).filter((k) => k.startsWith("loc_ver_")).map((k) => k.slice(8)).filter((id) => CAT.some((c) => c.id === id && !c.nano && !c.sf));
    if (!segnati.length || !window.caches) { ls("loc_mancanti", "[]"); return; }
    const ce = await caches.has("webllm/model");
    if (!ce) { ls("loc_mancanti", JSON.stringify(segnati)); if (window.Popup && Popup.toast) Popup.toast("Il telefono ha tolto " + segnati.length + " modello/i locale/i: vai in Gestore IA per riscaricarli (non lo faccio da solo)."); } else ls("loc_mancanti", "[]");
  } catch (e) { /* ok */ } }, 20000);
  window.Locale = { tetto: tettoGB, impostaTetto: (g) => ls("loc_tetto_gb", String(Math.max(0, +g || 0))), controllaTetto, ferma, memoriaCaricata, tocca, _motoreFinto: (eng, id) => { P.grande = eng; CARICATO = id; ls("loc_grande_mod", id); }, M, prepara, attivo, vettoriBiblio, webgpu: haWebGPU, pronta: () => attivo("grande") && (haWebGPU() || eNano(scelto())), abbina, genera, sim: (k) => SIM[k] || null, stato: (chi) => stato[chi] || (attivo(chi) ? "✅ Scaricato" : ""),
    cat: CAT, attivi, eAttivo, attiva, versNuova, segnaVersione, candidati, sceltaPerCompito, generaModo, ruoloDi: ruolo, scelto: () => ls("loc_grande_mod") || scelto() || M.grande.id, nomeMod, scegli, inMemoria, elimina, provaVelocita, banco, spazio, tieni, batteria, puoLavorare,
    staffetta: { ruoli: RUOLI, ruolo, attiva: staffAttiva, imposta: (v) => ls("loc_staff", v ? "1" : "0"), ultimo: () => ULT, caricato: () => CARICATO } };
})();
