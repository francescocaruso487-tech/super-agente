/* IA di riserva: OpenRouter (modelli gratuiti), Groq e gli altri fornitori gratuiti
   Pezzo staccato da assistenti.js: riceve dall'Assistente solo ciò che usa (ctx) e restituisce ciò che serve al resto. */
window.AssRiserve = (ctx) => {
  const { K, get, put, A, OR, GQ, SN, CO, ZA, omniURL, EXTRA, modKO, modFallito, modelliEx, chiaviDi, bid, voto, punteggioPer, settoreCorrente, usaExtra, oggi, ponte, cfURL, cfOn, CF_MOD, CF_TESTO, leggiPagina, conTempo, passo, aPagamento, contaUso } = ctx;
  // ---------- IA di riserva: OpenRouter (modelli gratuiti :free) e Groq ----------
  // stesso formato di domanda (OpenAI): sistema + storia + domanda; i documenti allegati non passano (solo testo)
  function formatoOAI(base) {
    const tx = (parts) => (parts || []).map((p) => p.text || "").filter(Boolean).join("\n");
    const allegati = base.contents.some((c) => (c.parts || []).some((p) => p.inline_data || p.inlineData));
    const msgs = [], sys = window.Italiano ? Italiano.conLingua(tx((base.systemInstruction || {}).parts)) : tx((base.systemInstruction || {}).parts);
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
    if (!r.ok || err) { const em = err && (err.message || err); const e = new Error(window.Italiano ? Italiano.traduci(typeof em === "string" ? em : "Errore " + r.status) : (typeof em === "string" ? em : "Errore " + r.status)); e.stato = r.ok ? +((err || {}).code) || 500 : r.status; throw e; }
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

  return { formatoOAI, OR_AUTO, modelliGroq, nomeOR, modelliOR, queryDa, cacheW, cercaWeb, blocoWeb, SN_MOD, ZA_MOD, CO_MOD, modelliForn, listaOR, chiamaOAI, rispondiRiserve };
};
