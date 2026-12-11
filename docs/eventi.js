/* 🔔 Bacheca degli eventi (v259, «sistema nervoso» dell'app): un solo posto dove i moduli scrivono cosa è successo e dove altri moduli possono ascoltare,
   senza doversi conoscere tra loro. Esempio: una missione trova una novità importante → scrive «missione.importante» → la coda delle approvazioni propone cosa farne.
   Piccola e senza dipendenze: emit(tipo, {testo, ...}), on(tipo | "*", fn), ultimi(n). Gli ultimi 60 eventi restano sul telefono (ass_eventi, solo testo breve). */
(() => {
  const K = "ass_eventi", A = [];
  const lg = () => { try { return JSON.parse(localStorage.getItem(K) || "[]"); } catch (e) { return []; } };
  function emit(tipo, dati) {
    const e = { tipo: String(tipo), testo: String((dati && dati.testo) || "").slice(0, 200), d: Date.now() };
    const L = lg(); L.push(e); try { localStorage.setItem(K, JSON.stringify(L.slice(-60))); } catch (x) { /* spazio pieno */ }
    A.forEach(([t, fn]) => { if (t === "*" || t === e.tipo || (t.endsWith(".*") && e.tipo.startsWith(t.slice(0, -1)))) { try { fn(Object.assign({}, dati || {}, { tipo: e.tipo, d: e.d })); } catch (x) { /* un ascoltatore che sbaglia non ferma gli altri */ } } });
    return e;
  }
  const on = (tipo, fn) => { A.push([tipo, fn]); return () => { const i = A.findIndex((x) => x[1] === fn); if (i >= 0) A.splice(i, 1); }; };
  window.Eventi = { emit, on, ultimi: (n) => lg().slice(-(n || 20)).reverse() };
})();
