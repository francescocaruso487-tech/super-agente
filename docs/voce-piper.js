/* 🗣️ Voce italiana migliore e offline (v299): Piper (MIT, rhasspy) con onnxruntime-web, tutto dentro l'app (cartella vendor/piper).
   OPZIONALE: la voce (circa 60 MB, «Paola») si scarica da Hugging Face SOLO se tocchi «Scarica la voce migliore»; poi resta nel telefono
   (archivio privato del browser) e funziona senza rete. Il testo non esce mai dal telefono (anche per i documenti riservati).
   Se qualcosa non parte, chi legge ripiega da solo sulla voce del telefono. `VocePiper.sintetizza(testo)` → Blob WAV. */
(() => {
  const VOCI = ["it_IT-paola-medium", "it_IT-riccardo-x_low"]; // la prima è la migliore; se manca ripiega sulla seconda (più leggera)
  const KEY = "voce_piper_id"; // voce scaricata
  let LIB = null, ORT = null;
  const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* ok */ } };
  const base = () => new URL("vendor/piper/", location.href).href;
  const supportato = () => !!(window.WebAssembly && navigator.storage && navigator.storage.getDirectory);
  function carica() {
    if (!LIB) LIB = (async () => {
      if (!globalThis.ort) await new Promise((ok, no) => { const s = document.createElement("script"); s.src = base() + "ort.min.js"; s.onload = ok; s.onerror = () => no(new Error("motore della voce non trovato")); document.head.appendChild(s); });
      ORT = globalThis.ort; return await import(base() + "vits.js");
    })().catch((e) => { LIB = null; throw e; });
    return LIB;
  }
  const installata = () => ls(KEY) || "";
  async function scarica(onProg) {
    const T = await carica(); let ultimo = null;
    for (const id of VOCI) {
      try { await T.download(id, (p) => { onProg && onProg(p && p.total ? Math.round((p.loaded * 100) / p.total) : 0, id); }); ls(KEY, id); return id; } catch (e) { ultimo = e; }
    }
    throw new Error("scarico non riuscito: " + String((ultimo && ultimo.message) || ultimo || "").slice(0, 120));
  }
  async function sintetizza(testo) {
    const id = installata(); if (!id) throw new Error("voce non scaricata");
    const T = await carica();
    return await T.predict({ text: String(testo).slice(0, 600), voiceId: id });
  }
  async function rimuovi() { try { const T = await carica(); await T.remove(installata()); } catch (e) { /* già tolta */ } ls(KEY, null); ls("voce_piper_on", null); }
  const attiva = () => !!installata() && ls("voce_piper_on") !== "0";
  window.VocePiper = { supportato, installata, attiva, scarica, sintetizza, rimuovi, imposta: (on) => ls("voce_piper_on", on ? "1" : "0"), _carica: carica, _ort: () => ORT };
})();
