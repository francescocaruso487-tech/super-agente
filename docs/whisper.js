// 🎙️ Whisper sul telefono: dettatura che gira tutta in locale (transformers.js + onnxruntime, Apache-2.0/MIT).
// Il modello si scarica una volta da Hugging Face e resta nella memoria del browser: poi funziona anche senza rete.
(function () {
  "use strict";
  const MODELLI = {
    tiny: { id: "Xenova/whisper-tiny", nome: "Leggero (~40 MB, veloce, meno preciso)" },
    base: { id: "Xenova/whisper-base", nome: "Medio (~80 MB, consigliato)" },
    small: { id: "Xenova/whisper-small", nome: "Preciso (~250 MB, più lento)" },
  };
  const S = { pipe: null, chi: "", carica: null, stato: "", prog: 0 };
  const lg = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } };
  const motore = () => lg("dett_motore", "telefono");
  const modello = () => (MODELLI[lg("dett_modello", "base")] ? lg("dett_modello", "base") : "base");
  function avvisa(fn) { try { (S.onStato || (() => {}))(S.stato, S.prog); } catch (e) {} if (fn) fn(S.stato, S.prog); }

  // la libreria è salvata compressa (.gz): si decomprime nel browser e si carica come modulo
  let LIB = null;
  function libreria() {
    if (!LIB) LIB = (async () => {
      const r = await fetch(new URL("vendor/transformers/transformers.min.js.gz", location.href)); if (!r.ok) throw new Error("libreria non trovata");
      const txt = await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).text();
      const u = URL.createObjectURL(new Blob([txt], { type: "text/javascript" }));
      try { return await import(u); } finally { setTimeout(() => URL.revokeObjectURL(u), 60000); }
    })().catch((e) => { LIB = null; throw e; });
    return LIB;
  }
  async function prepara(onStato) {
    const m = modello();
    if (S.pipe && S.chi === m) return S.pipe;
    if (S.carica && S.chi === m) return S.carica;
    S.chi = m; S.onStato = onStato;
    S.carica = (async () => {
      S.stato = "Avvio del motore…"; avvisa();
      const T = await libreria();
      const base = new URL("vendor/transformers/", location.href).href;
      T.env.allowLocalModels = false;
      T.env.backends.onnx.wasm.wasmPaths = { mjs: base + "ort-wasm-simd-threaded.jsep.mjs", wasm: base + "ort-wasm-simd-threaded.jsep.wasm" };
      T.env.backends.onnx.wasm.numThreads = 1; T.env.backends.onnx.wasm.proxy = false;
      const file = {};
      const p = await T.pipeline("automatic-speech-recognition", MODELLI[m].id, {
        dtype: "q8", device: "wasm",
        progress_callback: (x) => {
          if (x && x.status === "progress" && x.file) { file[x.file] = [x.loaded || 0, x.total || 0]; const v = Object.values(file), l = v.reduce((a, b) => a + b[0], 0), t = v.reduce((a, b) => a + b[1], 0); S.prog = t ? Math.round((l / t) * 100) : 0; S.stato = `Scarico il modello… ${S.prog}%`; avvisa(); }
        },
      });
      S.pipe = p; S.stato = "Pronto: funziona anche senza rete"; S.prog = 100; try { localStorage.setItem("dett_pronto", m); } catch (e) {} avvisa();
      return p;
    })().catch((e) => { S.carica = null; S.chi = ""; S.stato = "Errore: " + (e && e.message ? e.message : e); avvisa(); throw e; });
    return S.carica;
  }

  // audio registrato → mono 16 kHz
  async function a16k(blob) {
    const buf = await blob.arrayBuffer();
    const AC = window.AudioContext || window.webkitAudioContext, ac = new AC();
    const dec = await ac.decodeAudioData(buf); try { ac.close(); } catch (e) {}
    const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    const off = new OAC(1, Math.max(1, Math.ceil(dec.duration * 16000)), 16000);
    const src = off.createBufferSource(); src.buffer = dec; src.connect(off.destination); src.start();
    const r = await off.startRendering(); return r.getChannelData(0);
  }

  async function trascrivi(blob, onStato) {
    const p = await prepara(onStato);
    S.stato = "Trascrivo sul telefono…"; avvisa(onStato);
    const audio = await a16k(blob);
    const out = await p(audio, { language: "italian", task: "transcribe", chunk_length_s: 30, stride_length_s: 5 });
    S.stato = "Pronto: funziona anche senza rete"; avvisa(onStato);
    return String((out && out.text) || "").trim();
  }

  // registrazione "premi per parlare": avvia() → ferma() restituisce il testo
  const R = { rec: null, pezzi: [], stream: null };
  async function avvia() {
    R.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    R.pezzi = []; R.rec = new MediaRecorder(R.stream);
    R.rec.ondataavailable = (e) => { if (e.data && e.data.size) R.pezzi.push(e.data); };
    R.rec.start(1000);
    prepara().catch(() => {}); // intanto scalda il modello
  }
  function ferma(onStato) {
    return new Promise((ok, ko) => {
      if (!R.rec) return ok("");
      R.rec.onstop = async () => {
        try { R.stream.getTracks().forEach((t) => t.stop()); } catch (e) {}
        const blob = new Blob(R.pezzi, { type: R.rec.mimeType || "audio/webm" }); R.rec = null;
        try { ok(await trascrivi(blob, onStato)); } catch (e) { ko(e); }
      };
      try { R.rec.stop(); } catch (e) { ko(e); }
    });
  }
  const disponibile = () => !!(window.MediaRecorder && navigator.mediaDevices && window.WebAssembly && window.DecompressionStream && (window.OfflineAudioContext || window.webkitOfflineAudioContext));

  window.Whisper = { MODELLI, motore, modello, prepara, trascrivi, avvia, ferma, disponibile, stato: () => S.stato, pronto: () => lg("dett_pronto", "") === modello(), _S: S, _a16k: a16k, _libreria: libreria };
})();
