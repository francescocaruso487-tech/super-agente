// 🧠 IA sul telefono (transformers.js, gratis, anche offline):
//  - abbinamenti: un modello piccolo (multilingual-e5-small) capisce quali novità toccano quali pratiche;
//  - risposte brevi offline: un piccolo modello (Qwen2.5 0.5B) quando Gemini non è raggiungibile.
(function () {
  "use strict";
  const M = {
    emb: { id: "Xenova/multilingual-e5-small", nome: "Abbinamenti novità ↔ pratiche (~120 MB)", task: "feature-extraction", dtype: "q8" },
    chat: { id: "onnx-community/Qwen2.5-0.5B-Instruct", nome: "Risposte brevi offline (~500 MB)", task: "text-generation", dtype: "q4" },
  };
  const P = {}, C = {}, stato = {};
  const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {} };
  async function prepara(chi, onStato) {
    if (P[chi]) return P[chi];
    if (C[chi]) return C[chi];
    C[chi] = (async () => {
      stato[chi] = "Avvio…"; onStato && onStato(stato[chi]);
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
    const p = await prepara("chat");
    const msg = [{ role: "system", content: (sistema || "Sei un assistente di uno studio tecnico italiano.") + " Rispondi in italiano, in modo breve. Se non sei sicuro dillo chiaramente: non inventare norme o numeri." }, { role: "user", content: domanda.slice(0, 3000) }];
    const o = await p(msg, { max_new_tokens: 350, do_sample: false });
    const g = o && o[0] && o[0].generated_text; return String(Array.isArray(g) ? (g[g.length - 1] || {}).content || "" : g || "").trim();
  }
  window.Locale = { M, prepara, attivo, abbina, genera, sim: (k) => SIM[k] || null, stato: (chi) => stato[chi] || (attivo(chi) ? "✅ Scaricato" : "") };
})();
