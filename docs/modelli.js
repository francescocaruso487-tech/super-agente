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
    duvri: {
      nome: "DUVRI – Rischi da interferenze", ic: "🔀", norma: "D.Lgs. 81/2008, art. 26",
      per: ["sicurezza", "ingegnere", "geometra"],
      istr: "Redigi il DOCUMENTO UNICO DI VALUTAZIONE DEI RISCHI DA INTERFERENZE (DUVRI) secondo l'art. 26 del D.Lgs. 81/2008: dati del committente/datore di lavoro, dati dell'appaltatore, descrizione dell'appalto e dei luoghi, attività contemporanee, individuazione e valutazione dei rischi da interferenza (tabella rischio – misura – soggetto responsabile), misure di coordinamento e cooperazione, gestione emergenze, stima analitica dei costi della sicurezza da interferenze non soggetti a ribasso, verbale di sopralluogo congiunto e firme. Ricorda quando il DUVRI non è dovuto (art. 26 c. 3-bis).",
      sez: [{ t: "Soggetti e appalto", f: [
        { k: "committente", l: "Committente / datore di lavoro", tipo: "rub", da: "cliente" }, { k: "appaltatore", l: "Impresa appaltatrice", tipo: "rub" },
        { k: "luogo", l: "Luogo di esecuzione", p: true, da: "imm.indirizzo" }, { k: "comune", l: "Comune", da: "imm.comune" },
        { k: "oggetto", l: "Oggetto dell'appalto", tipo: "a" }, { k: "durata", l: "Durata (giorni)", tipo: "n" }, { k: "importo", l: "Importo contratto (€)", tipo: "n" }] },
        { t: "Interferenze", f: [{ k: "presenti", l: "Chi è presente durante i lavori", tipo: "c", o: ["Dipendenti del committente", "Pubblico / utenti", "Altre imprese", "Condomini / residenti", "Fornitori", "Studenti / pazienti"] },
          { k: "rischi", l: "Rischi da interferenza", tipo: "c", o: ["Transito di mezzi", "Caduta di materiale dall'alto", "Polveri e rumore", "Uso comune di aree e servizi", "Impianti elettrici in tensione", "Lavori in quota", "Sostanze chimiche", "Incendio", "Ostruzione vie di esodo", "Scivolamento e inciampo"] },
          { k: "misure", l: "Misure già previste", tipo: "a" }] }],
    },
    rischi: {
      nome: "Valutazione rischi specifici", ic: "📊", norma: "D.Lgs. 81/2008, Titoli VIII, IX, VI",
      per: ["sicurezza"],
      istr: "Redigi una VALUTAZIONE DEI RISCHI SPECIFICI per le mansioni indicate: per il RUMORE calcola LEX,8h con la formula del Titolo VIII Capo II partendo dai livelli e dai tempi di esposizione indicati (mostra il calcolo) e confronta con i valori di azione 80/85 dB(A) e limite 87 dB(A); per le VIBRAZIONI calcola A(8) mano-braccio e corpo intero con i valori indicati e confronta con valori d'azione e limite; per la MOVIMENTAZIONE MANUALE DEI CARICHI applica il metodo NIOSH (ISO 11228-1) con i dati indicati; per il rischio CHIMICO una valutazione qualitativa per le sostanze indicate. Per ogni rischio: esito, fascia, misure, sorveglianza sanitaria, DPI, formazione. Se mancano dati di input dillo e usa valori indicativi da banche dati (es. INAIL) dichiarandoli.",
      sez: [{ t: "Mansioni e rumore", f: [{ k: "impresa", l: "Impresa", tipo: "rub" },
        { k: "rumore", l: "Esposizione al rumore", tipo: "tab", col: [{ k: "mansione", l: "Mansione" }, { k: "attivita", l: "Attività / attrezzo" }, { k: "db", l: "Livello LAeq dB(A)" }, { k: "minuti", l: "Minuti al giorno" }] }] },
        { t: "Vibrazioni", f: [{ k: "vibr", l: "Esposizione a vibrazioni", tipo: "tab", col: [{ k: "mansione", l: "Mansione" }, { k: "attrezzo", l: "Attrezzo / mezzo" }, { k: "tipo", l: "Mano-braccio o corpo intero" }, { k: "aw", l: "Accelerazione m/s²" }, { k: "minuti", l: "Minuti al giorno" }] }] },
        { t: "Carichi e sostanze", f: [{ k: "mmc", l: "Movimentazione carichi", tipo: "tab", col: [{ k: "mansione", l: "Mansione" }, { k: "peso", l: "Peso (kg)" }, { k: "frequenza", l: "Sollevamenti/minuto" }, { k: "note", l: "Altezze, distanze, torsioni" }] },
          { k: "chimico", l: "Sostanze usate", tipo: "a" }] }],
    },
    pimus: {
      nome: "PiMUS – Ponteggi", ic: "🪜", norma: "D.Lgs. 81/2008, art. 134 e Allegato XXII",
      per: ["sicurezza", "geometra", "ingegnere"],
      istr: "Redigi il PIANO DI MONTAGGIO, USO E SMONTAGGIO (PiMUS) secondo l'Allegato XXII del D.Lgs. 81/2008: dati identificativi del luogo e dell'impresa, preposto e addetti con formazione, identificazione del ponteggio (tipo, autorizzazione ministeriale, schema tipo o progetto se oltre 20 m o fuori schema), disegno esecutivo da allegare, verifiche degli elementi e dell'ancoraggio prima del montaggio, sequenze di montaggio, trasformazione e smontaggio, sistemi di protezione anticaduta, regole di uso e verifiche periodiche, misure in caso di vento e intemperie, firme.",
      sez: [{ t: "Ponteggio", f: [{ k: "impresa", l: "Impresa", tipo: "rub" }, { k: "luogo", l: "Cantiere", p: true, da: "imm.indirizzo" }, { k: "comune", l: "Comune", da: "imm.comune" },
        { k: "tipo", l: "Tipo di ponteggio", tipo: "s", o: ["Telai prefabbricati", "Tubi e giunti", "Multidirezionale", "Misto"] }, { k: "marca", l: "Marca, modello e n. autorizzazione ministeriale" },
        { k: "altezza", l: "Altezza massima (m)", tipo: "n" }, { k: "sviluppo", l: "Sviluppo in pianta (m)", tipo: "n" }, { k: "schema", l: "Rientra negli schemi tipo del libretto?", tipo: "s", o: ["Sì", "No: serve progetto firmato", "Da verificare"] },
        { k: "ancoraggi", l: "Tipo di ancoraggi e appoggi", tipo: "a" }, { k: "preposto", l: "Preposto al montaggio", p: true }, { k: "addetti", l: "Addetti formati (nomi e corsi)", tipo: "a", p: true }, { k: "particolari", l: "Situazioni particolari (sbalzi, mantovane, teli, carichi)", tipo: "a" }] }],
    },
    coperture: {
      nome: "Elaborato tecnico della copertura", ic: "🏠", norma: "Normativa regionale sulle misure anticaduta in copertura",
      per: ["geometra", "ingegnere", "architetto", "sicurezza"],
      istr: "Redigi l'ELABORATO TECNICO DELLA COPERTURA (misure preventive e protettive contro le cadute dall'alto per i lavori di manutenzione futura): verifica prima quale norma regionale si applica nel Comune indicato (se la Regione non ha una legge specifica dillo e usa la norma UNI EN 795 e UNI 11578 come riferimento), descrizione della copertura, percorsi e accessi, scelta e posizionamento dei dispositivi di ancoraggio (classi A, C, linee vita), calcolo/verifiche da fare sull'ancoraggio alla struttura, tirante d'aria, elaborati grafici da allegare, certificazioni e dichiarazioni dell'installatore, manuale d'uso e manutenzione, firme.",
      sez: [{ t: "Copertura", f: [{ k: "luogo", l: "Edificio", p: true, da: "imm.indirizzo" }, { k: "comune", l: "Comune", da: "imm.comune" }, { k: "committente", l: "Committente", tipo: "rub", da: "cliente" },
        { k: "tipo", l: "Tipo di copertura", tipo: "s", o: ["A falde in tegole", "A falde in lamiera / pannelli", "Piana praticabile", "Piana non praticabile", "Curva / shed"] },
        { k: "pendenza", l: "Pendenza (%)", tipo: "n" }, { k: "altezza", l: "Altezza di gronda (m)", tipo: "n" }, { k: "struttura", l: "Struttura portante (legno, c.a., acciaio, laterocemento)" },
        { k: "accesso", l: "Accesso alla copertura", tipo: "s", o: ["Botola interna", "Abbaino", "Scala fissa esterna", "Da cestello / PLE", "Da terrazzo"] },
        { k: "dispositivi", l: "Dispositivi previsti", tipo: "c", o: ["Linea vita classe C", "Ancoraggi puntuali classe A", "Parapetti permanenti", "Ganci di sicurezza", "Passerelle"] }, { k: "note", l: "Note (impianti in copertura, lucernari…)", tipo: "a" }] }],
    },
    scavi: {
      nome: "Sicurezza scavi", ic: "⛏️", norma: "D.Lgs. 81/2008, artt. 118-121",
      per: ["sicurezza", "ingegnere", "geometra"],
      istr: "Redigi una RELAZIONE SULLA SICUREZZA DEGLI SCAVI: caratteristiche del terreno, profondità, angolo di declivio naturale e scelta tra scarpa o armatura delle pareti (artt. 118-121 D.Lgs. 81/2008), tipo di armatura e verifiche, distanze di sicurezza da cigli e carichi, accessi e uscite, presenza di acqua e sottoservizi, mezzi impiegati, sorveglianza e verifiche giornaliere, misure di emergenza, firme.",
      sez: [{ t: "Scavo", f: [{ k: "luogo", l: "Cantiere", p: true, da: "imm.indirizzo" }, { k: "comune", l: "Comune", da: "imm.comune" },
        { k: "tipo", l: "Tipo di scavo", tipo: "s", o: ["Sbancamento", "A sezione obbligata (trincea)", "Pozzo / plinto", "Scavo per fondazioni"] }, { k: "prof", l: "Profondità massima (m)", tipo: "n" }, { k: "largh", l: "Larghezza (m)", tipo: "n" },
        { k: "terreno", l: "Tipo di terreno", tipo: "s", o: ["Roccia", "Ghiaia / sabbia", "Argilla compatta", "Terreno di riporto", "Da relazione geologica"] }, { k: "falda", l: "Presenza di acqua / falda", tipo: "s", o: ["No", "Sì", "Non noto"] },
        { k: "vicinanze", l: "Nelle vicinanze", tipo: "c", o: ["Edifici", "Strada con traffico", "Sottoservizi", "Depositi di materiale", "Mezzi pesanti"] }, { k: "mezzi", l: "Mezzi impiegati", tipo: "a" }] }],
    },
    amianto: {
      nome: "Piano di lavoro amianto", ic: "⚠️", norma: "D.Lgs. 81/2008, art. 256",
      per: ["sicurezza", "ingegnere", "geometra"],
      istr: "Redigi il PIANO DI LAVORO per la rimozione/bonifica di materiali contenenti amianto secondo l'art. 256 del D.Lgs. 81/2008 e il D.M. 6/9/1994: natura, durata e luogo dei lavori, metodi di lavoro (incapsulamento, confinamento, rimozione), caratteristiche delle attrezzature e dei DPI, misure per la protezione dei lavoratori e dell'ambiente, decontaminazione, smaltimento (classificazione rifiuti, trasporto, discarica), misure di emergenza, verifiche di restituibilità, tempi di presentazione all'ASL (30 giorni prima, salvo urgenza). Ricorda che il piano va presentato dall'impresa iscritta all'Albo Gestori Ambientali cat. 10.",
      sez: [{ t: "Bonifica", f: [{ k: "impresa", l: "Impresa abilitata (cat. 10)", tipo: "rub" }, { k: "committente", l: "Committente", tipo: "rub", da: "cliente" }, { k: "luogo", l: "Sito", p: true, da: "imm.indirizzo" }, { k: "comune", l: "Comune", da: "imm.comune" },
        { k: "materiale", l: "Materiale", tipo: "s", o: ["Lastre di copertura in cemento-amianto", "Canne fumarie / serbatoi", "Pavimenti in vinil-amianto", "Coibentazioni friabili", "Altro"] },
        { k: "stato", l: "Compatto o friabile", tipo: "s", o: ["Compatto", "Friabile", "Da analisi"] }, { k: "quantita", l: "Quantità (m² o kg)", tipo: "n" }, { k: "metodo", l: "Metodo", tipo: "s", o: ["Rimozione", "Incapsulamento", "Confinamento"] },
        { k: "inizio", l: "Inizio previsto", tipo: "d" }, { k: "durata", l: "Durata (giorni)", tipo: "n" }, { k: "lavoratori", l: "Lavoratori addetti (n.)", tipo: "n" }, { k: "discarica", l: "Discarica / impianto di destinazione" }] }],
    },
    demolizioni: {
      nome: "Piano delle demolizioni", ic: "🧱", norma: "D.Lgs. 81/2008, artt. 150-156",
      per: ["sicurezza", "ingegnere", "geometra"],
      istr: "Redigi il PROGRAMMA/PIANO DELLE DEMOLIZIONI secondo gli artt. 150-156 del D.Lgs. 81/2008: verifica preliminare delle condizioni di conservazione e stabilità delle strutture, eventuali puntellamenti, sequenza delle demolizioni dall'alto verso il basso, metodo (manuale, meccanico, con pinza), convogliamento e caduta del materiale, zone interdette e sbarramenti, polveri e rumore, gestione dei rifiuti da C&D, sorveglianza, firme.",
      sez: [{ t: "Demolizione", f: [{ k: "luogo", l: "Edificio", p: true, da: "imm.indirizzo" }, { k: "comune", l: "Comune", da: "imm.comune" },
        { k: "tipo", l: "Tipo", tipo: "s", o: ["Demolizione totale", "Demolizione parziale", "Demolizioni interne (tramezzi, solai)"] }, { k: "struttura", l: "Struttura (muratura, c.a., acciaio, mista)" },
        { k: "piani", l: "Numero di piani", tipo: "n" }, { k: "metodo", l: "Metodo", tipo: "s", o: ["Manuale", "Meccanico con escavatore", "Pinza idraulica", "Misto"] },
        { k: "contesto", l: "Edifici o strade adiacenti", tipo: "a" }, { k: "amianto", l: "Presenza di amianto o materiali pericolosi", tipo: "s", o: ["No (verificato)", "Sì", "Da verificare"] }] }],
    },
    fascicolo: {
      nome: "Fascicolo dell'opera", ic: "📚", norma: "D.Lgs. 81/2008, art. 91 e Allegato XVI",
      per: ["sicurezza", "ingegnere", "architetto", "geometra"],
      istr: "Redigi il FASCICOLO CON LE CARATTERISTICHE DELL'OPERA secondo l'Allegato XVI del D.Lgs. 81/2008: Capitolo I descrizione dell'opera e soggetti; Capitolo II individuazione dei rischi, misure preventive e protettive in dotazione dell'opera e ausiliarie per OGNI intervento di manutenzione indicato (Schede II-1, II-2, II-3 con periodicità, rischi, misure, DPI); Capitolo III riferimenti alla documentazione di supporto (elaborati, impianti, strutture). Usa tabelle.",
      sez: [{ t: "Opera", f: [{ k: "luogo", l: "Opera", p: true, da: "imm.indirizzo" }, { k: "comune", l: "Comune", da: "imm.comune" }, { k: "committente", l: "Committente", tipo: "rub", da: "cliente" },
        { k: "descr", l: "Descrizione sintetica dell'opera", tipo: "a" }, { k: "fine", l: "Data fine lavori", tipo: "d" }] },
        { t: "Manutenzioni", f: [{ k: "parti", l: "Parti dell'opera da mantenere", tipo: "c", o: ["Copertura e lattonerie", "Facciate e intonaci", "Infissi", "Impianto elettrico", "Impianto idrico-sanitario", "Impianto termico", "Fotovoltaico", "Ascensore", "Strutture", "Aree esterne e verde", "Fognature e pozzetti"] },
          { k: "dotazioni", l: "Misure già presenti nell'opera (linea vita, parapetti…)", tipo: "a" }] }],
    },
    computo: { nome: "Computo metrico estimativo", ic: "🧮", norma: "", per: ["geometra", "ingegnere", "architetto", "perito"], computo: true },
  };
})();
