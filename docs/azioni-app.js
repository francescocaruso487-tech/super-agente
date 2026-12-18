/* 🗣️ Comandi per usare l'app (v362): scrivi o detta nella barra «aggancia la mappa alla Home», «togli il riquadro notizie», «carattere futuristico»,
   «profilo casa», «apri calcoli», «testo più grande». Funziona SUBITO con regole (senza IA, nulla esce dal telefono).
   Il modello piccolo sul telefono (FunctionGemma) si può collegare dopo: basta impostare `AzioniApp.modello = async (frase, catalogo) => ({azione, arg})`;
   se non c'è o non capisce, restano le regole. Ogni azione sa tornare indietro («Annulla» nell'avviso). */
(function () {
  "use strict";
  const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
  const avviso = (t, annulla) => { if (window.Popup) window.Popup.toast(t, annulla ? { annulla } : undefined); };
  const H = () => window.HOME, F = () => window.Funzioni;
  const FONT = { futuristic: "tech", geometric: "geo", pulit: "pulito", tond: "tondo", elegant: "grazie", tecnic: "mono", normal: "" };
  const riq = (t) => { const N = (H() || {}).NOMI || {}; const q = norm(t); if (!q) return null; return Object.keys(N).find((k) => norm(String(N[k]).replace(/^[^\wÀ-ÿ]+/u, "")).includes(q) || q.includes(norm(String(N[k]).replace(/^[^\wÀ-ÿ]+/u, "")).split(" ").slice(-1)[0]) && q.split(" ").some((w) => w.length > 3 && norm(N[k]).includes(w))) || null; };
  function funzione(t) { const f = F(); if (!f) return null; const r = f.cerca(t, 1)[0]; return r || null; }
  function prova(frase) {
    const q = norm(frase); if (!q || q.length < 4) return null; let m;
    // profili
    if ((m = q.match(/^(passa a |metti |vai su |usa )?(il )?(profilo|spazio)\s+(ufficio|lavoro|cantiere|casa|focus|risparmio)$/)) && H()) { const k = m[4] === "ufficio" ? "lavoro" : m[4]; H().applicaProfilo(k); avviso("Profilo " + m[4] + " attivo"); return { azione: "profilo", ok: true }; }
    // carattere
    if ((m = q.match(/^(metti |usa |cambia )?(il )?(carattere|font)\s+(?:(?:piu\s+)?(futuristic|geometric|pulit|tond|elegant|tecnic|normal)\w*)$/)) && window.Aspetto) { const A = window.Aspetto, a = A.leggi(), prima = a.fnt || "", k = Object.keys(FONT).find((x) => m[4].startsWith(x)); a.fnt = FONT[k]; A.salva(a); A.applica(); avviso("Carattere cambiato", () => { const b = A.leggi(); b.fnt = prima; A.salva(b); A.applica(); }); return { azione: "carattere", ok: true }; }
    // dimensione del testo
    if ((m = q.match(/^(rendi |metti |fai )?(il )?testo\s+(piu\s+)?(grande|piccolo|normale)$/)) && window.Aspetto) { const A = window.Aspetto, a = A.leggi(), prima = JSON.stringify(a.ts || {}), z = m[4] === "grande" ? 1.15 : m[4] === "piccolo" ? 0.9 : 1; a.ts = {}; ["home", "novita", "studio", "archivio", "altro"].forEach((t) => { if (z !== 1) a.ts[t] = z; }); A.salva(a); A.applica(); avviso("Testo " + m[4], () => { const b = A.leggi(); b.ts = JSON.parse(prima); A.salva(b); A.applica(); }); return { azione: "testo", ok: true }; }
    // riquadri della Home: aggiungi / togli
    if ((m = q.match(/^(aggiungi|metti|mostra|togli|nascondi|elimina|rimuovi)\s+(il |la |lo |le |i )?(riquadro|widget)\s+(.+?)(\s+(in|alla|dalla|nella)\s+home)?$/)) && window.Widget && H()) {
      const k = riq(m[4]); if (!k) return { azione: "riquadro", ok: false, msg: "Non trovo quel riquadro. Prova «＋ Aggiungi» nella Home." };
      const agg = /^(aggiungi|metti|mostra)$/.test(m[1]); const era = window.Widget.acceso(k);
      if (agg) window.Widget.accendi(k); else window.Widget.spegni(k); avviso((agg ? "Aggiunto: " : "Tolto: ") + H().NOMI[k].replace(/^[^\wÀ-ÿ]+/u, ""), () => { if (era) window.Widget.accendi(k); else window.Widget.spegni(k); }); return { azione: "riquadro", ok: true };
    }
    // funzioni agganciate alla Home
    if ((m = q.match(/^(aggancia|attacca|metti|aggiungi|togli|stacca|rimuovi)\s+(.+?)\s+(alla|dalla|in|nella)\s+home$/)) && F()) {
      const f = funzione(m[2]); if (!f) return { azione: "aggancio", ok: false, msg: "Non trovo quella funzione." }; const togli = /^(togli|stacca|rimuovi)$/.test(m[1]);
      if (togli) F().stacca(f.id); else { F().aggancia(f.id); if (window.Widget && !window.Widget.acceso("funzioni")) window.Widget.accendi("funzioni"); } if (H()) H().disegna();
      avviso((togli ? "Staccata: " : "Agganciata: ") + f.nome, () => { if (togli) F().aggancia(f.id); else F().stacca(f.id); if (H()) H().disegna(); }); return { azione: "aggancio", ok: true };
    }
    // apri una funzione per nome (solo se il nome combacia bene)
    if ((m = q.match(/^(apri|vai a|vai alla|vai al|mostrami|fammi vedere)\s+(il |la |lo |le |i |l )?(.+)$/)) && F()) {
      const t = m[3]; const f = funzione(t); if (f && norm(f.nome).split(" ").some((w) => w.length > 3 && t.includes(w))) { F().apri(f.id); return { azione: "apri", ok: true }; }
    }
    // v421: cose delicate (cancellare, inviare, pagare) NON si fanno dalla barra: si apre la funzione e si conferma lì
    if (/\b(cancella|svuota|elimina|invia|manda|spedisci|paga|pagare|bonifico|firma|deposita|protocolla)\b/.test(q) && /\b(pratica|pratiche|cliente|clienti|documento|documenti|backup|registro|fattura|preventivo|pec|mail|email|messaggio|relazione|cila|scia)\b/.test(q))
      return { azione: "rischio", ok: false, msg: "Questa cosa è delicata: non la faccio dalla barra. Aprila nella sua schermata e conferma lì." };
    return null;
  }
  window.AzioniApp = { prova, modello: null };
})();
