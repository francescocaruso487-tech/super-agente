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
  const P = {}, C = {}, stato = {};
  const haWebGPU = () => !!(navigator.gpu && window.DecompressionStream);
  let WL = null;
  function libWebLLM() {
    if (!WL) WL = (async () => {
      const r = await fetch(new URL("vendor/webllm/web-llm.min.js.gz", location.href)); if (!r.ok) throw new Error("libreria web-llm non trovata");
      const u = URL.createObjectURL(new Blob([await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).text()], { type: "text/javascript" }));
      try { return await import(u); } finally { setTimeout(() => URL.revokeObjectURL(u), 60000); }
    })().catch((e) => { WL = null; throw e; });
    return WL;
  }
  async function preparaGrande(onStato) {
    if (!haWebGPU()) throw new Error("questo browser non ha WebGPU (serve Chrome aggiornato)");
    const W = await libWebLLM(), ad = await navigator.gpu.requestAdapter().catch(() => null); if (!ad) throw new Error("la scheda grafica del telefono non è disponibile per il browser");
    const poca = (ad.limits && ad.limits.maxBufferSize < 1024 * 1024 * 1024) || ls("loc_grande_mod") === M.grande.piccolo;
    const id = poca ? M.grande.piccolo : M.grande.id;
    const eng = await W.CreateMLCEngine(id, { initProgressCallback: (x) => { const pc = Math.round((x.progress || 0) * 100); stato.grande = pc < 100 ? `Scarico… ${pc}%` : "Avvio…"; onStato && onStato(stato.grande); } });
    ls("loc_grande_mod", id); return eng;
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
    })().catch((e) => { C[chi] = null; stato[chi] = "⚠️ " + (e && e.message ? e.message : e); onStato && onStato(stato[chi]); throw e; });
    return C[chi];
  }
  const attivo = (chi) => ls("loc_" + chi) === "1";
  // vettori di significato (normalizzati) con memoria
  const VC = new Map();
  async function vettori(testi, tipo) {
    const p = await prepara("emb"), out = [], mancano = [];
    testi.forEach((t, i) => { const k = tipo + ":" + t.slice(0, 400); if (VC.has(k)) out[i] = VC.get(k); else mancano.push(i); });
    for (let j = 0; j < mancano.length; j += 16) {
      const gr = mancano.slice(j, j + 16), r = await p(gr.map((i) => (tipo === "q" ? "query: " : "passage: ") + testi[i].slice(0, 400)), { pooling: "mean", normalize: true });
      const L = r.tolist(); gr.forEach((i, k) => { out[i] = L[k]; VC.set(tipo + ":" + testi[i].slice(0, 400), L[k]); });
    }
    return out;
  }
  const cos = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
  // somiglianza tra il testo di una pratica e una lista di notizie: { idNotizia: 0..1 }
  const SIM = {};
  async function abbina(chiave, testo, notizie) {
    const [q] = await vettori([testo], "q"), V = await vettori(notizie.map((n) => n.titolo + ". " + (n.sintesi || "")), "p");
    const r = {}; notizie.forEach((n, i) => { r[n.id] = cos(q, V[i]); }); SIM[chiave] = r; return r;
  }
  async function genera(domanda, sistema) {
    if (attivo("grande") && haWebGPU()) {
      try {
        const e = await prepara("grande");
        const r = await e.chat.completions.create({ messages: [{ role: "system", content: (sistema || "Sei un tecnico di uno studio italiano.") + " Rispondi in italiano semplice e concreto. Se non sei sicuro dillo chiaramente: non inventare norme, articoli o numeri." }, { role: "user", content: domanda.slice(0, 6000) }], max_tokens: 900, temperature: 0.3, extra_body: { enable_thinking: false } });
        const t = String((((r.choices || [])[0] || {}).message || {}).content || "").replace(/<think>[\s\S]*?<\/think>/g, "").trim(); if (t) return t;
      } catch (e) { if (!attivo("chat")) throw e; }
    }
    const p = await prepara("chat");
    const msg = [{ role: "system", content: (sistema || "Sei un assistente di uno studio tecnico italiano.") + " Rispondi in italiano, in modo breve. Se non sei sicuro dillo chiaramente: non inventare norme o numeri." }, { role: "user", content: domanda.slice(0, 3000) }];
    const o = await p(msg, { max_new_tokens: 350, do_sample: false });
    const g = o && o[0] && o[0].generated_text; return String(Array.isArray(g) ? (g[g.length - 1] || {}).content || "" : g || "").trim();
  }
  window.Locale = { M, prepara, attivo, webgpu: haWebGPU, pronta: () => attivo("grande") && haWebGPU(), abbina, genera, sim: (k) => SIM[k] || null, stato: (chi) => stato[chi] || (attivo(chi) ? "✅ Scaricato" : "") };
})();
