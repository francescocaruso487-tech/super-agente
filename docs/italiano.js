// v424 — Tutto in italiano: traduce gli errori in inglese che arrivano da browser e servizi (IA, mappe, rete)
// e dà la regola «rispondi solo in italiano» a tutte le IA. Nomi propri e sigle restano come sono.
(function () {
  "use strict";
  const RETE = "Nessuna connessione o servizio non raggiungibile";
  const REGOLE = [
    [/failed to fetch|load failed|networkerror[^.]*|network request failed|network error|err_internet|fetch failed/i, RETE],
    [/signal is aborted|operation was aborted|the user aborted|request was aborted|aborted/i, "Operazione interrotta"],
    [/too many requests|rate.?limit/i, "Troppe richieste: limite gratuito raggiunto, riprova tra poco"],
    [/insufficient (balance|funds|credit|quota)|out of credits?|payment required|quota (exceeded|has been)|exceeded your (current )?quota|daily (limit|free)/i, "Crediti o quota gratuita esauriti"],
    [/invalid.{0,12}(api )?key|incorrect api key|unauthori[sz]ed|authentication|invalid (token|credentials)|api key (not valid|missing)/i, "Chiave non valida o non autorizzata"],
    [/forbidden|access denied|permission denied|notallowederror|not allowed/i, "Accesso o permesso negato"],
    [/model.{0,30}(not found|unavailable|not supported)|no endpoints found|does not exist/i, "Modello non disponibile"],
    [/context.{0,12}(length|window)|too long|maximum context|token limit/i, "Testo troppo lungo per questo modello"],
    [/timed? ?out|timeout|deadline exceeded/i, "Tempo scaduto: il servizio non ha risposto"],
    [/bad gateway|service unavailable|overloaded|temporarily unavailable|internal server error|server error|gateway/i, "Servizio momentaneamente non disponibile o sovraccarico"],
    [/not found|404/i, "Non trovato"],
    [/unexpected (token|end of json)|json.{0,20}(parse|position)|is not valid json|syntaxerror/i, "Risposta del servizio non leggibile"],
    [/quotaexceedederror|exceeded the quota|no space left|storage.{0,20}full/i, "Spazio del telefono pieno"],
    [/out of memory|memory access out of bounds|allocation failed|oom/i, "Memoria del telefono insufficiente"],
    [/webgpu|no available adapters|requestadapter/i, "WebGPU non disponibile su questo telefono"],
    [/notfounderror|requested device not found/i, "Dispositivo non trovato (microfono o fotocamera)"],
    [/notreadableerror|could not start (video|audio)/i, "Microfono o fotocamera già in uso da un'altra app"],
    [/geolocation|position unavailable|user denied geolocation/i, "Posizione non disponibile o negata"],
    [/certificate|ssl|tls|cors|cross-origin|blocked by/i, "Connessione bloccata dal sito (sicurezza o certificato)"],
  ];
  const EN = new Set("the and for with your you are this that from not has have will can please error failed invalid request response server service unable cannot could would should was were been being does did its it's an of to in is on by as or be at no yes try again later".split(" "));
  const IT = new Set("il lo la le gli un una di del della dei che per con non sono è e in su da al alla questo questa nel nella tra fra ma se più come anche errore manca serve prova riprova".split(" "));
  function sembraInglese(t) { const w = String(t || "").toLowerCase().match(/[a-z']+/g) || []; if (w.length < 2) return false; let e = 0, i = 0; w.forEach((x) => { if (EN.has(x)) e++; if (IT.has(x)) i++; }); return e >= 1 && e > i; }
  function traduci(msg) {
    const t = String(msg == null ? "" : msg); if (!t) return t;
    for (const [rx, it] of REGOLE) if (rx.test(t)) return it;
    // inglese non riconosciuto: si dice in italiano che il servizio ha risposto con un errore e si lascia il testo originale solo come dettaglio
    return sembraInglese(t) ? "Il servizio ha risposto con un errore (dettaglio originale: " + t.slice(0, 100) + ")" : t;
  }
  const REGOLA_LINGUA = "\n\nLINGUA: rispondi SEMPRE e SOLO in italiano. Se le fonti o le pagine sono in un'altra lingua, traduci in italiano ciò che riporti; lascia nella lingua originale solo nomi propri, sigle e titoli di norme straniere.";
  const conLingua = (sys) => (/rispondi sempre e solo in italiano/i.test(sys || "") ? sys : (sys || "") + REGOLA_LINGUA);
  // errori di rete del browser (TypeError «Failed to fetch», «Load failed»…) e interruzioni (AbortError) con messaggio in italiano; il nome dell'errore non cambia
  if (!window.__fetchItaliano && window.fetch) {
    window.__fetchItaliano = 1; const f0 = window.fetch.bind(window);
    window.fetch = function () { return f0.apply(null, arguments).catch((e) => {
      if (e && e.name === "AbortError") { const x = new DOMException("Operazione interrotta", "AbortError"); throw x; }
      if (e && e.name === "TypeError" && /failed to fetch|load failed|networkerror|network request failed|fetch failed/i.test(e.message || "")) { const x = new TypeError(RETE); throw x; }
      throw e; }); };
  }
  window.Italiano = { traduci, RETE, REGOLA_LINGUA, conLingua, sembraInglese };
})();
