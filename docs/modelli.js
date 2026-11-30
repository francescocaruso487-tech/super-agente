/* Modelli guidati (stile software tecnici): schede da compilare, precompilate dalla pratica e dalla rubrica.
   Tipi di campo: t testo, a testo lungo, n numero, d data, s scelta, c caselle (più scelte), tab tabella, rub rubrica.
   p: true = dato personale, resta sul telefono (all'IA arriva un segnaposto). da: precompilazione. */
(() => {
  const LAVORAZIONI = ["Allestimento e smobilizzo del cantiere", "Recinzione e viabilità di cantiere", "Demolizioni e rimozioni", "Scavi e movimento terra", "Fondazioni", "Opere in cemento armato (casseri, ferri, getti)", "Strutture in acciaio", "Murature e tramezzature", "Solai", "Coperture e lavori in quota", "Impermeabilizzazioni", "Intonaci", "Massetti e sottofondi", "Pavimenti e rivestimenti", "Cappotto termico", "Infissi e serramenti", "Impianto elettrico", "Impianto idrico-sanitario", "Impianto termico / gas", "Impianto fotovoltaico", "Opere in cartongesso", "Tinteggiature e verniciature", "Montaggio e smontaggio ponteggi", "Rimozione amianto (ditta abilitata)", "Opere esterne e sistemazioni", "Pulizia finale"];
  const MACCHINE = ["Autocarro", "Escavatore / miniescavatore", "Pala gommata / bobcat", "Autogru", "Gru a torre", "Betoniera", "Autobetoniera e pompa cls", "Piattaforma di lavoro elevabile (PLE)", "Montacarichi / argano", "Ponteggio metallico fisso", "Trabattello", "Scale portatili", "Sega circolare", "Flessibile (smerigliatrice)", "Trapano / avvitatore", "Martello demolitore", "Tagliapiastrelle", "Saldatrice", "Compressore", "Gruppo elettrogeno", "Utensili manuali"];
  const SOSTANZE = ["Cemento e malte", "Calce", "Additivi per calcestruzzo", "Disarmanti", "Vernici e smalti", "Solventi e diluenti", "Collanti e adesivi", "Siliconi e sigillanti", "Guaine bituminose e primer", "Schiume poliuretaniche", "Carburanti e oli", "Polveri (silice, legno)", "Fibre isolanti"];
  const DPI = ["Casco di protezione", "Scarpe antinfortunistiche", "Guanti", "Occhiali / visiera", "Otoprotettori", "Mascherina FFP2/FFP3", "Imbracatura anticaduta", "Indumenti ad alta visibilità", "Tuta da lavoro", "Ginocchiere"];
  const ORG = ["Recinzione di cantiere", "Accessi carrabile e pedonale separati", "Cartellonistica", "Baraccamenti / servizi igienici", "Spogliatoio e refettorio", "Impianto elettrico di cantiere", "Impianto di messa a terra", "Protezione scariche atmosferiche", "Aree di deposito materiali", "Zona stoccaggio rifiuti", "Viabilità interna", "Presidi di primo soccorso", "Estintori"];

  window.MODELLI = {
    pos: {
      nome: "POS – Piano operativo di sicurezza", ic: "🦺", norma: "D.Lgs. 81/2008, art. 89 e Allegato XV punto 3.2.1",
      per: ["sicurezza", "geometra", "ingegnere", "architetto"],
      istr: "Redigi il PIANO OPERATIVO DI SICUREZZA (POS) completo secondo l'Allegato XV punto 3.2.1 del D.Lgs. 81/2008: dati identificativi dell'impresa (con datore di lavoro, RSPP, medico competente, RLS, addetti emergenze), mansioni di sicurezza in cantiere, descrizione dell'attività di cantiere e delle modalità organizzative e dei turni, elenco di ponteggi/opere provvisionali/macchine/impianti, elenco sostanze pericolose con schede di sicurezza, esito della valutazione del rumore, misure preventive integrative al PSC; per OGNI lavorazione selezionata una scheda con fasi, attrezzature, rischi (con valutazione probabilità × danno), misure di prevenzione e DPI; procedure di emergenza, documentazione formazione e informazione, elenco documenti da tenere in cantiere, firme.",
      sez: [
        { t: "Impresa esecutrice", f: [
          { k: "impresa", l: "Impresa (dalla rubrica)", tipo: "rub" },
          { k: "datore", l: "Datore di lavoro", p: true }, { k: "ateco", l: "Attività / codice ATECO" },
          { k: "posizioni", l: "Posizioni INAIL, INPS, Cassa Edile", p: true }, { k: "ccnl", l: "CCNL applicato", tipo: "s", o: ["Edilizia industria", "Edilizia artigianato", "Edilizia cooperative", "Metalmeccanico", "Altro"] },
          { k: "rspp", l: "RSPP", p: true }, { k: "medico", l: "Medico competente", p: true }, { k: "rls", l: "RLS / RLST", p: true },
          { k: "ps", l: "Addetti primo soccorso", p: true }, { k: "antincendio", l: "Addetti antincendio ed emergenze", p: true },
          { k: "dirtec", l: "Direttore tecnico di cantiere", p: true }, { k: "capo", l: "Capocantiere / preposto", p: true }] },
        { t: "Cantiere", f: [
          { k: "indirizzo", l: "Indirizzo del cantiere", p: true, da: "imm.indirizzo" }, { k: "comune", l: "Comune", da: "imm.comune" },
          { k: "committente", l: "Committente", tipo: "rub", da: "cliente" }, { k: "cse", l: "Coordinatore per l'esecuzione (CSE)", p: true },
          { k: "opera", l: "Descrizione dei lavori affidati all'impresa", tipo: "a" },
          { k: "inizio", l: "Data inizio lavori", tipo: "d" }, { k: "durata", l: "Durata prevista (giorni)", tipo: "n" },
          { k: "orari", l: "Orario e turni di lavoro", v: "Lun-Ven 8:00-12:00 / 13:00-17:00" }, { k: "maxlav", l: "Numero massimo lavoratori in cantiere", tipo: "n" }] },
        { t: "Lavoratori in cantiere", f: [
          { k: "lavoratori", l: "Lavoratori", tipo: "tab", col: [{ k: "nome", l: "Nominativo", p: true }, { k: "mansione", l: "Mansione" }, { k: "qualifica", l: "Qualifica / livello" }, { k: "formazione", l: "Formazione (corsi e scadenze)" }] }] },
        { t: "Lavorazioni", f: [{ k: "lavorazioni", l: "Lavorazioni svolte dall'impresa", tipo: "c", o: LAVORAZIONI }, { k: "altrelav", l: "Altre lavorazioni", tipo: "a" }] },
        { t: "Macchine e attrezzature", f: [{ k: "macchine", l: "Macchine, opere provvisionali e attrezzature", tipo: "c", o: MACCHINE }, { k: "altremac", l: "Altre attrezzature", tipo: "a" }] },
        { t: "Sostanze e DPI", f: [{ k: "sostanze", l: "Sostanze e preparati pericolosi", tipo: "c", o: SOSTANZE }, { k: "dpi", l: "DPI forniti", tipo: "c", o: DPI },
          { k: "rumore", l: "Esito valutazione rumore", tipo: "s", o: ["Inferiore a 80 dB(A)", "Tra 80 e 85 dB(A)", "Tra 85 e 87 dB(A)", "Superiore a 87 dB(A)", "Da valutare"] }] },
        { t: "Note", f: [{ k: "note", l: "Misure integrative, subappalti, note", tipo: "a" }] },
      ],
    },
    psc: {
      nome: "PSC – Piano di sicurezza e coordinamento", ic: "🏗️", norma: "D.Lgs. 81/2008, art. 100 e Allegato XV punto 2",
      per: ["sicurezza", "ingegnere", "architetto", "geometra"],
      istr: "Redigi il PIANO DI SICUREZZA E COORDINAMENTO (PSC) completo secondo l'Allegato XV punto 2 del D.Lgs. 81/2008: identificazione e descrizione dell'opera, individuazione dei soggetti, area di cantiere (caratteristiche, rischi esterni e trasmessi all'esterno), organizzazione del cantiere, analisi delle lavorazioni per fasi con rischi e misure, interferenze tra lavorazioni e prescrizioni di sfasamento spazio-temporale, misure di coordinamento per uso comune di apprestamenti e attrezzature, cooperazione e informazione tra imprese, organizzazione emergenze e primo soccorso, cronoprogramma, durata in uomini-giorno, stima dei COSTI DELLA SICUREZZA (punto 4 Allegato XV) in forma di tabella analitica con voci, quantità, prezzi indicativi da verificare sul prezzario regionale, firme.",
      sez: [
        { t: "Dati generali", f: [
          { k: "indirizzo", l: "Indirizzo del cantiere", p: true, da: "imm.indirizzo" }, { k: "comune", l: "Comune", da: "imm.comune" },
          { k: "committente", l: "Committente", tipo: "rub", da: "cliente" }, { k: "rl", l: "Responsabile dei lavori", p: true },
          { k: "progettista", l: "Progettista", p: true }, { k: "dl", l: "Direttore dei lavori", p: true }, { k: "csp", l: "CSP / CSE", p: true, da: "tecnico" },
          { k: "natura", l: "Natura dell'opera", tipo: "a" }, { k: "importo", l: "Importo presunto lavori (€)", tipo: "n" },
          { k: "inizio", l: "Data presunta inizio", tipo: "d" }, { k: "durata", l: "Durata (giorni)", tipo: "n" },
          { k: "uomgg", l: "Uomini-giorno stimati", tipo: "n" }, { k: "maxlav", l: "Numero massimo lavoratori", tipo: "n" }, { k: "imprese", l: "Imprese e lavoratori autonomi previsti", tipo: "a" }] },
        { t: "Area di cantiere", f: [
          { k: "area", l: "Caratteristiche dell'area", tipo: "c", o: ["Centro abitato", "Area isolata", "Edifici confinanti", "Strada pubblica adiacente", "Linee elettriche aeree", "Sottoservizi (gas, acqua, fogna)", "Alberi / vegetazione", "Scuole o ospedali vicini", "Corsi d'acqua", "Terreno in pendenza", "Edificio abitato durante i lavori"] },
          { k: "rischiest", l: "Rischi esterni e trasmessi all'esterno (descrizione)", tipo: "a" }] },
        { t: "Organizzazione del cantiere", f: [{ k: "org", l: "Apprestamenti e organizzazione", tipo: "c", o: ORG }, { k: "orgnote", l: "Note sull'organizzazione", tipo: "a" }] },
        { t: "Lavorazioni e interferenze", f: [{ k: "lavorazioni", l: "Lavorazioni previste", tipo: "c", o: LAVORAZIONI }, { k: "interf", l: "Interferenze e sovrapposizioni previste", tipo: "a" }] },
        { t: "Cronoprogramma", f: [{ k: "crono", l: "Fasi", tipo: "tab", col: [{ k: "fase", l: "Fase / lavorazione" }, { k: "inizio", l: "Inizio (settimana)" }, { k: "durata", l: "Durata (giorni)" }, { k: "imprese", l: "Impresa" }] }] },
        { t: "Emergenze", f: [{ k: "ospedale", l: "Pronto soccorso più vicino" }, { k: "emerg", l: "Organizzazione emergenze e numeri utili", tipo: "a", v: "112 Numero unico emergenze" }] },
      ],
    },
    notifica: {
      nome: "Notifica preliminare", ic: "📨", norma: "D.Lgs. 81/2008, art. 99 e Allegato XII",
      per: ["sicurezza", "geometra", "ingegnere", "architetto"],
      istr: "Redigi la NOTIFICA PRELIMINARE secondo l'art. 99 e l'Allegato XII del D.Lgs. 81/2008 (destinatari ASL e Ispettorato del lavoro competenti), con tutti i punti numerati dell'Allegato XII. Indica anche se la notifica è obbligatoria nel caso specifico (art. 99 comma 1) e le modalità di invio (in Campania di norma telematica).",
      sez: [{ t: "Dati della notifica", f: [
        { k: "data", l: "Data della comunicazione", tipo: "d", da: "oggi" }, { k: "indirizzo", l: "Indirizzo del cantiere", p: true, da: "imm.indirizzo" }, { k: "comune", l: "Comune", da: "imm.comune" },
        { k: "committente", l: "Committente", tipo: "rub", da: "cliente" }, { k: "natura", l: "Natura dell'opera", tipo: "a" },
        { k: "rl", l: "Responsabile dei lavori", p: true }, { k: "csp", l: "Coordinatore progettazione", p: true, da: "tecnico" }, { k: "cse", l: "Coordinatore esecuzione", p: true, da: "tecnico" },
        { k: "inizio", l: "Data presunta inizio lavori", tipo: "d" }, { k: "durata", l: "Durata presunta (giorni)", tipo: "n" },
        { k: "maxlav", l: "Numero massimo presunto lavoratori", tipo: "n" }, { k: "nimprese", l: "Numero previsto di imprese e lavoratori autonomi", tipo: "n" },
        { k: "imprese", l: "Imprese già selezionate", tipo: "a", p: true }, { k: "importo", l: "Ammontare complessivo presunto dei lavori (€)", tipo: "n" }] }],
    },
    sopralluogo: {
      nome: "Verbale di sopralluogo", ic: "📝", norma: "",
      per: ["geometra", "ingegnere", "architetto", "perito", "sicurezza"],
      istr: "Redigi un VERBALE DI SOPRALLUOGO professionale completo: intestazione, data e ora, luogo, presenti, scopo, descrizione dello stato dei luoghi, constatazioni puntuali numerate, eventuale documentazione fotografica (elenco), conclusioni e prescrizioni, firme dei presenti.",
      sez: [{ t: "Sopralluogo", f: [
        { k: "data", l: "Data", tipo: "d", da: "oggi" }, { k: "ora", l: "Ora", v: "" }, { k: "indirizzo", l: "Luogo", p: true, da: "imm.indirizzo" }, { k: "comune", l: "Comune", da: "imm.comune" },
        { k: "committente", l: "Committente", tipo: "rub", da: "cliente" }, { k: "presenti", l: "Presenti", tipo: "a", p: true },
        { k: "scopo", l: "Scopo del sopralluogo", tipo: "s", o: ["Rilievo stato di fatto", "Verifica conformità", "Consegna lavori", "Verifica avanzamento lavori", "Accertamento danni / vizi", "Verifica sicurezza cantiere", "Collaudo / fine lavori", "Altro"] },
        { k: "constatazioni", l: "Cosa hai constatato (anche appunti veloci)", tipo: "a" }, { k: "foto", l: "Foto scattate (elenco)", tipo: "a" }, { k: "prescrizioni", l: "Prescrizioni e decisioni", tipo: "a" }] }],
    },
    computo: { nome: "Computo metrico estimativo", ic: "🧮", norma: "", per: ["geometra", "ingegnere", "architetto", "perito"], computo: true },
  };
})();
