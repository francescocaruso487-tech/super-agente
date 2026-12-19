/* 🗑️ Conferma su OGNI cancellazione (v382, scelta di Francesco 13/12): un solo intercettatore. Ogni tasto che elimina (elenco sotto) apre prima il popup
   «Eliminare?» con Annulla; col «sì» il tocco viene ripetuto. Se il gestore chiede già conferma da sé (confirm / Popup.conferma) non si ripete la domanda.
   Nuovo tasto che elimina? Aggiungi il suo attributo data-… in ELIMINA (la prova conferma_elimina.py fallisce se manca). */
(() => {
  // attributo → [cosa, dove va a finire]
  const ELIMINA = {
    "data-ass-del": ["la pratica", ""], "data-mis-togli": ["questa misura", ""], "data-ass-clidel": ["il cliente", ""], "data-ass-cdel": ["questo elemento", ""], "data-cdel": ["questa voce", ""],
    "data-cardel": ["questa voce", ""], "data-codel": ["questa voce", ""], "data-saldel": ["questa voce", ""], "data-mtdel": ["questa riga", ""], "data-compdel": ["questo compito", ""],
    "data-ass-docdel": ["il documento", ""], "data-ass-deldoc": ["il documento", ""], "data-ass-dizdel": ["questa voce del dizionario", ""], "data-ass-verdel": ["questa versione", ""],
    "data-ass-frdel": ["questo elemento", ""], "data-ass-fotodel": ["la foto", ""], "data-ass-rilcanc": ["il rilievo", ""], "data-ass-togliris": ["questa risposta", ""],
    "data-ass-stvia": ["la carta intestata", ""], "data-ass-locvia": ["il modello scaricato", ""], "data-ass-condvia": ["la condivisione", ""],
    "data-ass-clivia": ["il cliente", ""], "data-ass-tgtogli": ["il collegamento Telegram", ""],
    "data-sm-canc": ["la schermata", "tolti"], "data-sop-del": ["questo sopralluogo", ""], "data-scan-via": ["questa scansione", ""], "data-rm-del": ["questa riga del registro", ""],
    "data-rm-pdel": ["questa pratica del registro", ""], "data-ric-via": ["la ricetta", ""], "data-pn-via": ["la nota", "tolti"], "data-av-via": ["l'appunto", "tolti"], "data-gis-impvia": ["il file importato", "tolti"], "data-gis-fvia": ["la fonte", "tolti"], "data-rg-del": ["la regola", ""], "data-off-del": ["la zona scaricata", ""],
    "data-mis-del": ["la missione", ""], "data-inc-del": ["l'incarico", ""], "data-gi-via": ["la chiave", ""], "data-fm-via": ["questa voce", ""], "data-cf-delr": ["la riga", ""],
    "data-cf-delc": ["la colonna", ""], "data-cn-via": ["questa voce del cantiere", ""], "data-bib-via": ["il documento della biblioteca", ""], "data-mod-del": ["il modello", ""],
    "data-hm-wsdel": ["il layout", ""], "data-cst-v": ["tutto il cestino", ""], "data-mon-noti-azz": ["il registro delle notifiche", ""],
    "data-reg-vuota": ["il registro attività", ""], "data-ass-kpiux": ["questo indicatore", ""], "data-hm-diario": ["questa voce del diario", ""], "data-perf-azzera": ["il registro dei blocchi", ""], "data-mon-azzera": ["il registro del monitor", ""],
  };
  // attributi che contengono «del/canc/via/togli» ma NON eliminano nulla (inviare, avviare, togliere dalla vista con recupero in «Tolti», ripristinare o aprire)
  const NO = ["data-ass-corso-via", "data-ass-slinvia", "data-ass-frinvia", "data-ass-invia", "data-bk-invia", "data-pia-avvia", "data-fm-addviag", "data-sm-del", "data-cestino", "data-cst-x", "data-asp-reset", "data-mod-reset", "data-hm-screset", "data-wd-via"];
  window.ConfermaElimina = { ELIMINA, NO };
  const SOLO = { "data-hm-diario": (el) => el.getAttribute("data-hm-diario") !== "copia" };
  const SEL = Object.keys(ELIMINA).map((k) => "[" + k + "]").join(",");
  let ok = 0;
  const nativa = window.confirm;
  window.confirm = function (m) { if (Date.now() < ok) { ok = 0; return true; } return nativa.apply(this, arguments); };
  const aspetta = () => (window.Popup && window.Popup.conferma);
  function installa() {
    if (!aspetta() || window.Popup._cf) return; const c0 = window.Popup.conferma; window.Popup._cf = 1;
    window.Popup.conferma = function (o) { if (Date.now() < ok) { ok = 0; return Promise.resolve(true); } return c0.apply(this, arguments); };
  }
  document.addEventListener("click", (e) => {
    if (window._cfRipeti || (window.Popup && window.Popup.ok) || !e.target.closest) return; installa();
    const el = e.target.closest(SEL); if (!el || el.closest(".pp-ov")) return;
    const a = el.getAttributeNames().find((n) => ELIMINA[n] && (!SOLO[n] || SOLO[n](el))); if (!a || !window.Popup) return;
    e.preventDefault(); e.stopImmediatePropagation();
    const [che, dove] = ELIMINA[a], riga = el.closest(".ass-comp,.bib-doc,.bib-r,li,tr,.card"), nome = ((riga && riga.querySelector("b,strong,h4,h3")) || {}).textContent || "";
    window.Popup.conferma({ pericolo: true, icona: "🗑️", titolo: "Eliminare?", testo: `Stai per eliminare ${che}${nome && nome.length < 50 ? ` «${nome.replace(/^[^\wÀ-ÿ]+/u, "").trim()}»` : ""}.` + (dove === "tolti" ? " Resta in «Tolti»: la potrai rimettere." : " Non si può annullare."), ok: "Elimina", annulla: "Annulla" }).then((s) => {
      if (!s || !el.isConnected) return; ok = Date.now() + 1500; window._cfRipeti = true; try { el.click(); setTimeout(() => { const e2 = el.isConnected ? el : (a && document.querySelector("[" + a + (el.getAttribute(a) ? "=\"" + CSS.escape(el.getAttribute(a)) + "\"" : "") + "]")); if (e2 && /Sicuro|Tocca ancora/i.test(e2.textContent)) { window._cfRipeti = true; ok = Date.now() + 1500; e2.click(); setTimeout(() => { window._cfRipeti = false; }, 80); } }, 60); } finally { setTimeout(() => { window._cfRipeti = false; }, 80); }
    });
  }, true);
  setTimeout(installa, 0);
})();
