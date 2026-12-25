# Consulente del lavoro — confronto con i software paghe (v88)

Riferimenti di mercato (funzioni pubbliche): Zucchetti Paghe/HR, TeamSystem HR, Wolters Kluwer (Paghe/Arca), Inaz, Paghe Web.

| Funzione dei software paghe | Nell'app | Note |
| --- | --- | --- |
| Elaborazione cedolino | parziale | stima da lordo a netto (IRPEF 2026, detrazioni art. 13, cuneo L. 207/2024) |
| Costo del lavoro / budget | sì | INPS azienda, INAIL ‰, Cassa Edile, TFR, costo orario |
| TFR (maturato e rivalutazione) | sì | quota ÷ 13,5, 1,5% + 75% inflazione, 0,50% FPLD |
| Ferie, permessi, ROL | sì | maturazione in dodicesimi e residui |
| Scadenzario paghe | sì | F24 il 16, UniEmens a fine mese, autoliquidazione INAIL 16/2, CU 16/3 |
| Lettere: assunzione, contestazione disciplinare | sì | modelli guidati `assunzione`, `disciplinare_l` |
| Assistente IA del consulente | sì | Gemini gratuito, riunioni con commercialista/avvocato |
| UniEmens, CU, 770, invii telematici | no | serve abilitazione Entratel/INPS: fuori ambito |
| Comunicazioni UniLav, CCNL aggiornati automaticamente | no | servono banche dati a pagamento |
| Presenze/timbrature | no | eventuale estensione futura |

Parità stimata sulle funzioni utili a uno studio piccolo: 7/10. Fuori ambito per scelta: invii telematici e banche dati CCNL a pagamento.

## v110–v112 (1 dic 2026)
- v110: calcoli in chat (CALCOLO:), documenti proposti (DOCUMENTO: + ≥60%), scadenze automatiche con .ics, richiesta documenti WhatsApp/email, preventivo dalla pratica.
- v111: scheda 🧰 Attrezzi: rilievo a voce (superfici, volumi, commerciale DPR 138/98) con Word; sopralluogo con foto → verbale .docx vero (zip creato sul telefono); lettura documenti con OCR Tesseract sul telefono (niente all'IA); calcolatore tolleranze Salva Casa (art. 34-bis).
- v112: "Compilalo a voce" per ogni modello (POS anche per costruttore e geometra); scadenzario nella scheda cliente con "metti tutte nel calendario". Il SAL dal computo esisteva già (contabilità lavori).

## v120 (1 dic 2026)
- Geologo: figura completa (ruolo, accoglienza, voce, parole chiave, esempi), modelli Relazione geologica, Piano delle indagini, Istanza vincolo idrogeologico (con Come si fa), calcolatori Vs,eq e categoria di sottosuolo (Ss, Cc, St, amax) e Pendenza/categoria topografica; aggiunto a terre e rocce, segnalazione inquinamento, app Sarno.
- Visura PDF letta sul telefono (pdf.js 3.11 in vendor/pdf, isEvalSupported=false); PDF scansionati letti con OCR.
- Foto del sopralluogo con data e GPS (EXIF della foto o posizione del telefono), stampate sulla foto e nel verbale con link alla mappa.
- Firma col dito di tecnico e committente, inserita nel Word.
- Attrezzi spostati nel modulo attrezzi.js (creaAttrezzi), assistenti.js più piccolo.
- Marcatore CALCOLO: i valori possono contenere ";" (strati).

## v121 (1 dic 2026) — 8 nuove figure
Agronomo e forestale, Esperto energia (EGE), Amministratore di condominio, Tecnico acustico, Archeologo, Professionista antincendio, Esperto digitale, Valutatore immobiliare (26 figure in tutto).
- Ogni figura: ruolo con norme, area e specialità, azioni, parole chiave per l'accoglienza, esempi, voce.
- Modelli con Come si fa: relazione agronomica zona agricola, scheda CER, assemblea di condominio, impatto acustico, VPIA, denuncia ritrovamento (art. 90), SCIA antincendio, piano digitale, rapporto di valutazione.
- Calcolatori: zona agricola, fotovoltaico/CER, quorum condominiali (art. 1136), rumore (somma, distanza, limiti), rischio archeologico, carico di incendio (S.2 DM 3/8/2015), scadenze digitali, stima MCA/capitalizzazione.
- Modelli e calcolatori esistenti assegnati anche alle nuove figure; fattura con cassa 2%; titoli delle pratiche dall'accoglienza ripuliti ("Sono ," tolto).
- Test nuove_figure.py: 9/9 figure riconosciute dall'accoglienza, calcoli in chat ok.

## v122 (1 dic 2026) — ecosistema
- Notizie per professione: nuove professioni acustico, archeologo, antincendio, digitale (aree.json) e fonti dedicate (archeologia preventiva, PEC/SPID/firma, acustica, prevenzione incendi, GSE CER); figure collegate.
- Ogni assistente: blocco "SEMPRE AGGIORNATO" nel prompt (profilo giovane e intraprendente, formazione continua, software e portali della materia, ultime novità della materia, cose da imparare).
- "La stanza" di ogni professionista: novità della materia, cosa sta imparando, software, documenti (avviano una pratica), strumenti.
- Collegamenti: chip "🔗 Collegati" sotto le risposte (documenti e strumenti dello stesso argomento), guide con link «…» a strumenti e modelli, scadenze del cliente con link alla pratica, notizia → "Chiedi allo Studio cosa cambia" (pratica 📰 con domanda pronta).

## v124 (1 dic 2026) — domande dei clienti
- Accoglienza: se il cliente fa domande, prima risposta completa (ISTR_CLIENTE: tutte le domande, parole semplici, costi, tempi, rischi, documenti, "Come possiamo aiutarla noi"), poi il colloquio, che sa di non dover ripetere.
- Durante il colloquio: una domanda del cliente riceve risposta completa e la domanda in sospeso viene riproposta.
- Regola generale: più domande nello stesso messaggio → risposta a tutte.
- "Collegati" non compare sotto le domande del colloquio e i messaggi brevi.

## v125 (1 dic 2026) — idee da mattpocock/skills, rifatte da zero
- Sotto le risposte: 🤔 Più semplice (wait-what), 📋 In compiti (to-tickets → COMPITO con date).
- Strumenti della pratica: 📋 Aiutami a decidere (to-questionnaire), 🎓 Insegnami a puntate (teach), 🧐 Controlla il piano (grill-me), 📝 Passaggio di consegne (handoff), 🩺 Diagnosi di un difetto (diagnosing-bugs), 📚 Cosa abbiamo imparato (retro) → lezioni salvate in ass_lezioni e usate nei prompt delle pratiche simili.

## v126 (1 dic 2026) — video YouTube (feed ufficiali, gratis)
- fetch.py: fonti con "youtube": canale (UC…), utente, o video da cui ricavare il canale; tipo "video".
- 9 canali verificati: ACCA (dal video NE-Qw8ZN9fQ), CNI, Geometri in Rete, Consiglio Nazionale Geologi, Entrate in video, ENEA Eventi, GSE, INAIL, Prevenzione Incendi Italia.
- App: 🎬 nelle notizie, "▶️ Guarda il video", sezione "🎬 Video per imparare" nella stanza.
- Valutati e scartati: REA (reverse engineering, licenze), Agent Reach (sessioni copiate, regole delle piattaforme).

## v127 – idee da google/elephant-goldfish-model
- 🐟 Revisione a mente fresca: sotto ogni documento, un revisore esterno senza storia della chat controlla errori, ipotesi, norme, parti mancanti e rischi; verdetto «Pronto da inviare / Da correggere».
- ⚠️ Documento da aggiornare: impronta di cliente, immobile e dati del modulo salvata col documento; se cambiano compare l'avviso con 🔄 Rigenera.
- Test: replica/test/e2e/revisione_drift.py

## v128 – 🎓 Fammi studiare (idea da amosblomqvist/learnharness, nessun codice copiato: AGPL)
- Studio → «🎓 Fammi studiare»: argomento + docente. Test d'ingresso (una domanda alla volta, con chip di sicurezza 😎/🤔/🎲 e «perché»), mappa TAPPA (fatto/ora/dopo), lezione con previsione, esercizi.
- APPRESO: <concetto> | <fonte> → localStorage ass_appreso. Se esce una notizia sull'argomento dopo lo studio: avviso «Novità su quello che hai studiato» e 🔁 Cosa cambia?
- Test: replica/test/e2e/corso.py

## v129 – Affitti brevi e turistici: modulo nazionale (Commercialista)
- Modello locbrevi con Come si fa, calcolatore affbrevi, novità operativa a 7 figure, tema tolto da Da imparare. Dettagli: competenze/2026-12-02-affitti-brevi-modulo-nazionale.md

## v130 – Edilizia scolastica per il Geometra
- Modello fascscuola, strumento ritlav (penali art. 126), novità per tecnici, filtro «portale». Dettagli: competenze/2026-12-02-edilizia-scolastica-geometra.md

## v131 – Case accessibili UE per il Geometra
- Modello censsfitti, strumento recupero, novità per tecnici, filtro «case». Dettagli: competenze/2026-12-02-case-accessibili-geometra.md

## v132 – 📁 Faldone della pratica
- La scheda Doc diventa Faldone: Cosa serve (dalle guide dei modelli in corso, auto-riconoscimento + tocco manuale), Caricati da te per categoria, file dai software (qualsiasi formato, non letti dall IA), Preparati dallo Studio con stato (In preparazione / Da rivedere / Inviato; la 🐟 con «Da correggere» porta a Da rivedere), Prepara come con i software dello Studio (elaborato con struttura del software + tabella importabile + passi da completare), messaggio al cliente con ciò che manca, ZIP con indice. Barra 📁 in cima alla chat; il faldone entra nel prompt.
- Test: replica/test/e2e/faldone.py

## v133 – Elaborati solo nel Faldone
- In chat resta il parlato: scheda «Ho preparato X» con la NOTA PER TE (cosa completare), stato, 📁 Apri, Word, 🐟. Durante la preparazione: «Sto preparando X nel Faldone» in chat e riga ⏳ nel Faldone. Visore nel Faldone: leggi (dati compilati), ✏️ modifica e salva, 🔄 rigenera, copia, 🗑 elimina (resta una traccia in chat), indietro torna alla lista.
- Test: replica/test/e2e/elaborati.py

## v134 – Politica: Senato automatico e avvisi meno allarmisti
- scripts/politica.py: blocco senato (dati aperti del Senato via SPARQL, poi pagina ufficiale, poi Wikidata; controlli su gruppi e totale; diagnosi in docs/data/debug_senato.json). SPARQL Camera con 3 tentativi. Contatore falliti.
- app: avviso solo dopo 2 errori di fila o dati più vecchi di 24 ore; fonte mostrata.

## v135 – idee da lemomo-ai/lemo-opuscar (nessun codice copiato)
- 🎨 Carta intestata dello Studio (Faldone → 🎨): nome, sottotitolo, indirizzo, contatti, P.IVA, logo, colore, piè di pagina, firma automatica (precompilata dai dati del tecnico), anteprima dal vivo. creaDocx aggiunge header/footer (logo, Pag. X di Y) a tutti i Word.
- Word degli elaborati ora .docx vero (titoli, tabelle, grassetti) anche nello ZIP.
- 📑 Prima la scaletta (interruttore in Modelli, attivo di base): per elaborati/modelli/software prima l indice da approvare, cambiare o lasciare; poi il documento segue la scaletta.
- Test: replica/test/e2e/carta_scaletta.py (docx verificato con python-docx e LibreOffice).

## v136 – altre idee da mattpocock/skills (research, wayfinder, ask-matt), rifatte da zero
- 🔎 Ricerca su fonti ufficiali: nota di ricerca con fonti per ogni affermazione, nel Faldone (salta la scaletta).
- 🗺️ Mappa delle decisioni: DECISIONE: chi | domanda | cosa sapere | cosa blocca → p.decisioni in ✅ Compiti, una alla volta (💬 Parliamone, ✅ Decisa → memoria della pratica).
- 🧭 Quale strumento mi serve? (in 🧾 Modelli): APRI: modello|calcolo|strumento → pulsanti che aprono; id non esistenti scartati.
- Strumenti parlati (decidi, insegna, piano, diagnosi, lezioni, decisioni, quale) restano in chat, non nel Faldone.
- Corretto: i calcolatori dentro la pratica allargavano la pagina.
- Test: replica/test/e2e/ricerca_decisioni.py

## v137 – idee da msitarzewski/agency-agents (MIT, nessun codice copiato)
- 🪪 Scheda professionale per tutte le 26 figure (missione, cosa consegna, regole comuni dello Studio, come misura un lavoro fatto bene, stile): nella stanza e nel prompt.
- 📊 Sintesi per il cliente (strumento, nel Faldone, senza scaletta; usa compiti e decisioni).
- 🚦 Controllo prima di inviare: quando un elaborato passa a Inviato verifica revisione 🐟, dati cambiati, segnaposto vuoti, documenti mancanti, dati cliente non inseriti; Correggi / Rigenera / Invia lo stesso.
- Test: replica/test/e2e/scheda_sintesi_gate.py

## v138 – ripasso di tutti i link (REA, mattpocock, Agent Reach, EGM, LearnHarness, Lemo-Opuscar, The Agency, Colibri, ArtCraft): 14 idee, nessun codice copiato
- 📊 Contatore richieste Gemini del giorno (chip nello Studio, avviso limite 429). ✍️ Istruzioni personali per professionista e per tutto lo Studio (stanza → prompt). 📌 Fonti e incognite nelle risposte tecniche.
- ⏱️ Tempo per pratica (avvia/ferma nell'intestazione, tariffa oraria, elenco in 💶 Compensi). ⚖️ Controllo conflitti: il cliente compare in altre pratiche → avviso, «verificato».
- 🕘 Versioni degli elaborati (modifica, rigenera, confronto frase per frase, ripristino). 🐟🐟 Revisione a più occhi (revisori scelti, punto di vista di ciascuno). 🎬 Riassumi il video (Gemini legge il link YouTube). 🆕 Feed GitHub di QGIS, FreeCAD, Bonsai BIM, PDF Arranger.
- 📐 Schema dei locali dal rilievo (SVG → PNG, nel Faldone e nel verbale). ✏️ Segna sulle foto (freccia, cerchio, riquadro, quota, testo; originale tenuta). 🤖 Difetti trovati dall'assistente (box_2d di Gemini → riquadri modificabili, nota).
- 📎 PDF per il portale (pdf-lib 1.17.1 MIT in docs/vendor/pdflib: unico o file numerati, limite MB, foto alleggerite, elaborati impaginati). ⏳ Documenti in coda: un lavoro alla volta ma gli altri aspettano in fila, si può lavorare su altre pratiche, avviso «Pronto».
- Test: uso_istr_tempo_conf, versioni_occhi_video, schema_segna, pdf_coda.

## v139 – giro di controllo con le 11 skill
- Vedi replica/audit-v138.md: versioni max 5, memoria visibile, fetch tiene video e software, form compiti, singolari, nota privacy foto.

## v140 – 🔎 Ricerca unica nello Studio
- Barra in cima allo Studio: clienti (nome, CF, contatti, profilo), pratiche (titolo, immobile, fatti, compiti, decisioni), elaborati, file del faldone (IndexedDB), conversazioni, cose studiate, lezioni. Tutte le parole, accenti ignorati, evidenziate; tocco → apre cliente, pratica, elaborato nel visore o il messaggio evidenziato. Anche nella scheda Cerca: gruppo «Nello Studio». Solo sul telefono.
- Test: replica/test/e2e/ricerca_unica.py

## v141 – la scelta resta al centro delle righe che scorrono
- ui.js: dopo ogni aggiornamento, la voce scelta (.chip.on, scheda attiva, aria-selected) viene portata al centro della sua riga scorrevole (professionisti, calcolatori, «Parla con», sezioni notizie, schede). Solo per le voci nuove: lo scorrimento a mano resta.
- Test: replica/test/e2e/scelta_centrata.py

## v142 – idee dai 16 repo (tutte tranne il voto 1-5)
- 💬 Frasi pronte (8 base + le tue, variabili {nome} {pratica} {mancanti} {appuntamento} {importo} {recensione}; WhatsApp/email/copia).
- 📅 Proponi gli orari al cliente (3 orari liberi dagli orari di studio, cosa portare; scelta → compito con ora + .ics; ora in Agenda).
- 📣 Farsi trovare su Google (parole «servizio + città», checklist profilo, link recensioni nella frase «Pratica conclusa»: niente voto).
- 🗂️ Bacheca: Nuova → In corso → Attendo il cliente → Inviata → Chiusa (◀ ▶, fase anche nei Compiti, ⚠️ sollecitare dopo 7 giorni).
- ❓ Verifiche in sospeso: le righe «Da verificare» delle risposte diventano voci da spuntare o compiti.
- 📊 Cronoprogramma dei compiti (barre nascita → scadenza, oggi, colori). 🗺️ Decisioni con il «perché» (anche nei fatti per l'IA).
- 🔗 Collegamenti tra pratiche: documentato (stesso cliente, indirizzo, foglio/particella) o dedotto (stessa via, stesso cognome).
- 📰 Notizia → «Può riguardare queste pratiche» (parole in comune + professionista) → bozza nella pratica.
- 🗓️ Il punto della settimana (locale, senza IA): scaduti, settimana, attesa cliente, ferme, decisioni, verifiche, da incassare.
- 📖 Dizionario della dettatura (CILA, SCIA, DOCFA, DURC, … + correzioni tue). 🌍 Istruzioni per la squadra in 12 lingue (traduzione + ritraduzione di controllo, voce Gemini o del telefono, WhatsApp).
- ♻️ Cache delle risposte: riassunto video, «cosa cambia» e traduzioni non si ripagano (60 giorni, 40 voci).
- Test: frasi_orari_farsi, bacheca_verifiche, dettatura_lingue_cache.

## v143 – 🗺️ Mappa catastale (gratis, senza account)
- docs/mappa.js + Leaflet 1.9.4 (BSD-2, docs/vendor/leaflet). Dallo Studio (chip 🗺️ Mappa) e dalla pratica (🗺️ in testa, bottone in Dati).
- Strati: particelle con numeri, fabbricati, fogli (WMS Agenzia Entrate CC BY 4.0, come immagine), zone OMI (Geopoi). Base OpenStreetMap.
- Ricerca scritta o dettata: indirizzo (Nominatim) oppure «comune foglio X particella Y [sub Z]», anche «5/1009». Tocco → particella, superficie grafica e perimetro, zona OMI con quotazioni €/m² (vendita e affitto).
- «Metti nella pratica» (comune, foglio, particella, sub, superficie grafica, OMI nei Dati e nei fatti), «Estratto nel Faldone» (SVG dai dati CC BY → PNG, categoria Catasto), «Apri una pratica qui», «Copia», «Portami qui», 📏 Misura.
- Dettatura nella chat: «foglio 7 particella 12 sub 3» riempie i dati dell'immobile.
- Bot scripts/catasto.py (workflow catasto.yml): indice per comune dal WFS a riquadri; le richieste arrivano dall'app via ntfy; elenco comuni con codice catastale in data/comuni.json.
- Limiti: subalterni e punti fiduciali non disponibili gratis; ogni comune nuovo è pronto entro ~1 ora dalla prima ricerca.
- Analisi con le 11 skill: replica/recon-mappa.md. Sonde dei servizi: replica/sonde/. Test: replica/test/e2e/mappa.py.

## v144 – mappa con i dati veri
- Indici reali: Marcianise (19.638 particelle, 35 fogli, 1,4 MB) e Caserta (26.048 particelle, 79 fogli, 2,5 MB); elenco 7.888 comuni con codice catastale.
- Correzioni: semplificazione degli anelli (prima i poligoni collassavano), fogli ricavati dalle particelle, allegati distinti («foglio 5 (allegato Z)»), comuni divisi in sezioni (Caserta): se la sezione non è detta si cerca in tutte e si avvisa.

## v145 – ASL, igiene e prevenzione
- Notizie: nuova sezione «ASL, igiene e prevenzione» (ASL e dipartimenti di prevenzione; igiene edilizia, alimenti e strutture; amianto, radon, legionella e rischi). Fonti: ASL Caserta (allargata), ASL della Campania, Regione Campania sanità e prevenzione, Ministero della Salute prevenzione, ISS, Conferenza Stato-Regioni, INAIL (linee guida), stampa di settore.
- Corretto un errore vecchio (v13): la sezione «Sicurezza cantieri e lavoro» era stata sovrascritta da «Sicurezza e privacy» della Tecnologia; ora sono due sezioni distinte (sicurezza / sicurezza_tech).
- fetch.py: la sezione propria della fonte resta tra le due assegnate se la notizia la tocca.
- Modelli + guide: notifica amianto art. 250, notifica art. 67 (modello unico), comunicazione locali interrati art. 65 (all'INL dal 2025), asseverazione igienico-sanitaria, notifica sanitaria Reg. 852/2004, programma di controllo amianto D.M. 6/9/1994, relazione radon, valutazione legionella.
- Calcolatore «Requisiti igienici dell'alloggio (D.M. 5/7/1975)» con deroghe Salva Casa. Aggiornamento per l'assistente con le regole ASL.
- Test: replica/test/e2e/asl_prevenzione.py.

## v146 – mappa che ruota, 💡 opportunità, giro con le 11 skill
- Mappa su OpenLayers 10 (BSD-2, docs/vendor/ol): rotazione con due dita, bussola per tornare a nord, scala; catasto WMS riproiettato da EPSG:4258. Leaflet rimosso.
- 💡 Opportunità: per ogni pratica aperta l'app confronta le notizie degli ultimi 60 giorni con titolo, modelli, fatti, decisioni e ultimi messaggi (parole poco comuni in comune + segnali utili: bando, detrazione, proroga, circolare…). Banner in chat e faldone con «Ci conviene? Chiedi allo studio» e «Non serve»; riquadro nello Studio; 💡 accanto alle pratiche. L'assistente apre con «💡 Opportunità:» quando una fonte fornita permette di spendere meno, guadagnare, fare prima o ridurre rischi.
- Giro di controllo: replica/audit-v146.md (cache ridotta, bot catasto accetta solo codici validi, test con percorsi assoluti).
- Test: replica/test/e2e/opportunita.py; mappa.py aggiornato (rotazione).

## v147 – sempre aggiornati: fonti nuove, studio quotidiano, verifica norme
- scripts/scopri_fonti.py + workflow fonti.yml (ogni giorno; scoperta una volta a settimana): siti trovati più volte nelle ricerche delle fonti seguite; enti pubblici aggiunti da soli (max 8 a giro), siti privati in docs/data/fonti_proposte.json da approvare nella pagina Fonti (la scelta arriva al bot via ntfy «APPROVA/RIFIUTA dominio»).
- 📚 Studio quotidiano: alla prima apertura del giorno una domanda a Gemini legge le novità normative, ufficiali e dei software e salva per ogni professionista fino a 3 regole nuove (45 giorni) che entrano nelle istruzioni; pannello in «Da imparare» con «Studia adesso».
- ⚖️ Verifica norme: nel controllo prima dell'invio l'app elenca le norme citate, cerca notizie e Gazzetta su modifiche/abrogazioni e, a richiesta, verifica sul web con la ricerca Google di Gemini (fonti citate); «Aggiorna il documento» lo rigenera come nuova versione con le norme corrette.
- Test: replica/test/e2e/studio_norme.py.

## v148 – Normattiva, trafilatura, Whisper sul telefono
- 📜 scripts/norme.py + workflow norme.yml (ogni giorno 05:17): per 32 norme base (TU edilizia, D.Lgs. 81/2008, codici appalti/ambiente/paesaggio, energia, prevenzione incendi, Salva Casa…) legge su Normattiva (dati aperti CC BY 4.0) la pagina «Aggiornamenti all'atto» e salva in docs/data/norme.json numero di modifiche, ultima modifica (data, atto, articoli) e ultime 6. Norme citate e non presenti: l'app le chiede al bot via ntfy (topic_norme, «dlgs|2008|81»).
- App: nel riquadro ⚖️ ogni norma mostra le modifiche da Normattiva con link al testo vigente; modifica negli ultimi 18 mesi o abrogazione = ⚠️/⛔, avviso nel controllo prima dell'invio e nota per «Aggiorna il documento».
- anteprime.py con trafilatura (Apache-2.0): dal corpo dell'articolo ricava solo dati derivati (norme citate, scadenze future, importi), senza salvare il testo. Mostrati come chip nella notizia e nelle 💡 opportunità; le norme citate pesano nel confronto con la pratica e nella verifica norme.
- 🎙️ Whisper nel browser (transformers.js 4.3.2 + onnxruntime-web, docs/vendor/transformers, ~28 MB): nel Dizionario dettatura si sceglie «Whisper sul telefono» e il modello (tiny/base/small, da Hugging Face, scaricato una volta). La dettatura registra e trascrive in locale al tocco di ⏹, anche offline.
- Sonda 6: pagina aggiornamenti di Normattiva leggibile con sessione; l'export AKN diretto risponde «Errore» (non usato).
- Test: replica/test/e2e/registro_whisper.py.

## v149 – lo studio che studia da solo e si riunisce
- 🚪 I colleghi entrano da soli (predefinito; 🚪 nello Studio per tornare a «chiedono di entrare»): massimo 3, si confrontano e si correggono citando la norma vigente, poi il responsabile fa il quadro finale. «🤫 Basta colleghi» ferma il giro.
- 📣 Avviso spontaneo: con la pratica aperta, se una novità degli ultimi 7 giorni la riguarda, il tecnico di riferimento (quello del team con la professione della notizia) interviene da solo in chat, verificando il testo ufficiale con la ricerca web (fonti mostrate «🔎 Verificato sul web»). Massimo 2 al giorno per pratica; disattivabile.
- ☕ Studio notturno + riunione del mattino: lo studio quotidiano ora verifica sul web e produce anche le righe «CAFFE» con cui ogni professionista passa le novità ai colleghi di altre materie; diventano conoscenze del destinatario e un riquadro nello Studio.
- ⚖️ Agente norme sul telefono: documenti già consegnati che citano norme modificate dopo la consegna (registro Normattiva).
- 🤖 scripts/agenti.py + agenti.yml (3 volte al giorno): avvisi ntfy ad app chiusa per novità ufficiali, bandi, norme modificate, scadenze (15 giorni) e riunione del lunedì; calendario docs/data/scadenze.ics da aggiungere a Google Calendar. Pannello «🔔 Avvisi e agenti».
- 🧠 docs/locale.js: modelli sul telefono (transformers.js) per abbinare novità e pratiche (multilingual-e5-small) e per risposte brevi offline (Qwen2.5 0.5B) quando Gemini non risponde.
- Test: replica/test/e2e/riunione_agenti.py; i test del vecchio flusso usano ass_ingresso="chiedi".

## v150 – Corsi di sicurezza e Accordo Stato-Regioni 2025 (Geometra)
- Modello corsosic con Come si fa, strumento corsisic (ore, modalità e scadenze per ruolo), novità operativa a 7 figure, tema tolto da Da imparare. Dettagli: competenze/2026-12-03-corsi-sicurezza-accordo-2025-geometra.md

## v151 – QGIS e vincoli per l'Architetto
- Modello vincoliqgis con Come si fa, strumento georef (punti, RMS, errore ammissibile, coordinate UTM 33N), novità operativa, tema imparato. Dettagli: competenze/2026-12-03-qgis-vincoli-architetto.md

## v152 – Eduscopio e privacy della scuola (Privacy e DPO)
- Modello esitiprivacy con Come si fa, strumento celle (soglia minima, dati delicati, ricavabilità per sottrazione), novità operativa, tema imparato. Dettagli: competenze/2026-12-03-eduscopio-privacy-dpo.md

## v153 – Competenze già imparate non tornano in «Da imparare»
- Le competenze segnalate in chat dagli assistenti (salvate sul telefono) ora passano anche loro dal filtro dei temi imparati: QGIS, corsi sicurezza, Eduscopio… non ricompaiono e non vengono più aggiunte. Il prompt chiede di non segnalare competenze già note; QGIS aggiunto agli strumenti dell'Architetto. Test imparate_chat.py.

## v154 – Smistamento automatico delle novità (niente pulsanti)
- Tolti i riquadri «Novità per le tue pratiche» e «Commentala ora / Non serve». Ogni giorno (25 s dopo l'apertura, poi ogni 30 min se non fatto) la «segreteria tecnica» legge fino a 40 novità degli ultimi 4 giorni e le confronta con le pratiche in corso e le 10 archiviate più recenti, con l'IA sul senso e non sulle parole (1 domanda); scarta da sola il resto.
- Per ogni abbinamento (max 2 per pratica, 8 al giorno) il tecnico competente scrive da solo nella chat della pratica, verificando sul web; per le archiviate dice se conviene ricontattare il cliente. Segno 📣 N nella Scrivania e negli elenchi (si azzera aprendo la pratica), notifica ntfy sul canale degli avvisi. Test smistamento.py.

## v155 – Dalla chat alla mappa: via e comune → foglio e particella
- Causa del bug: senza dati dell'immobile la mappa si apriva sull'ultima vista salvata (es. Sparanise).
- mappa.js: indirizzoNelTesto (via/piazza/contrada… + nome + civico anche in frasi dettate), comuneVicino (comune più vicino alla via, parole intere), localizza (Nominatim con civico → indice catastale: particella che contiene il punto o le 3 più vicine entro 150 m, con sezione).
- Chat: quando scrivi o detti un indirizzo il tecnico risponde «📍 Ho cercato sulla mappa…: foglio, particella (altre vicine…)», dati salvati DA CONFERMARE; la 🗺️ si apre sulla particella; «Usa nella pratica» li conferma. Test chat_mappa.py.

## v156 – Ufficio autonomo (bozze di propria iniziativa, ad app aperta)
- Dopo ogni scambio in chat (6 s dopo) il «capo ufficio» sceglie fino a 2 documenti da preparare subito tra i modelli dei professionisti della pratica; annuncia «🗂️ Ci mettiamo al lavoro…» e ognuno prepara la bozza in coda, chiudendo con «Mi manca:». Max 4 bozze al giorno per pratica, non ripete modelli già fatti. Pulsante «🗂️ Ufficio: lavora da solo / aspetta». Test ufficio.py. Prossimo: lavoro notturno sul bot (vedi piano nel progetto).

## v157 – Formatori sulla sicurezza (Geometra)
- Modello formatoresic con Come si fa, strumento formatore (prerequisito, criterio, triennio, ore mancanti, responsabile del progetto), novità operativa; filtro dei temi imparati allargato a «Corso datore di lavoro», «accordo stato regioni 2025», «formatori… sicurezza». Dettagli: competenze/2026-12-04-formatori-sicurezza-geometra.md

## v158 – Apprendimento automatico
- «Da imparare» non richiede più l'utente: ogni 30 minuti ad app aperta (e 40 s dopo l'avvio) fino a 6 argomenti vengono studiati dal «responsabile della formazione» con verifica sul web; le schede (ass_apprese) entrano nel prompt della figura («Competenze che hai studiato da solo»), gli argomenti vecchi o pubblicitari sono scartati e tutti spariscono dalla lista. Notizie più vecchie di 21 giorni escluse. Riquadro «📚 Imparato da soli». Test auto_apprendimento.py.

## v159 (4 dic 2026)
- IA di riserva per gli assistenti: di base rispondono prima OpenRouter (modelli gratuiti `:free`, elenco aggiornato da openrouter.ai/api/v1/models) e Groq (llama-3.3-70b, gpt-oss-120b, qwen3-32b…), Google alla fine per risparmiarlo (`ass_ordine`, scelta «Chi risponde per primo»); domande con documenti allegati o ricerca web vanno subito a Google. Chiavi facoltative salvate solo sul telefono (`ass_okey`, `ass_gkey`) nella schermata 🔑 Chiavi IA.
- Le riserve rispondono solo col testo: niente documenti allegati né ricerca web (lo segnala nella risposta). Limite giornaliero OpenRouter (50/giorno senza credito) riconosciuto: si ferma fino a mezzanotte UTC e passa a Groq.
- Voce e verifica delle norme restano su Gemini. Test: `replica/test/e2e/riserve.py`.

## v160 (4 dic 2026)
- Studio, barra in alto riordinata: le sezioni (Accoglienza, Pratiche, Rubrica, Calcolatori, Compensi, Agenda, Bacheca, Farsi trovare, Mappa) sono una griglia 3×3 fissa, senza scorrimento. La riga a scorrimento dei professionisti (Tutte + figure) resta solo in Accoglienza e Pratiche. Nuova voce 🏢 Pratiche (`data-ass-prat`).
- Una sola sezione accesa alla volta: `sez()` e `azzeraSez()`. Prima Bacheca restava accesa e copriva Calcolatori/Compensi/Rubrica, e con Calcolatori/Compensi/Agenda restava acceso anche il professionista: due voci accese → la riga si centrava su quella sbagliata.
- Contatore richieste: niente più «📊 Oggi N richieste · ⚠️ limite raggiunto» nella barra, ora un bottoncino «📊 N» / «⚠️ N» accanto alla ricerca. Il pannello si apre sotto la ricerca, ha la ✕ e si chiude da solo cambiando sezione. Conta i «limite raggiunto» per fornitore (Google, OpenRouter, Groq; `ass_uso.qf`).
- Test: `replica/test/e2e/barra_studio.py`; aggiornati `scelta_centrata.py` e `giro_schermate.py` (tocco su Pratiche prima del professionista).

## v161 (4 dic 2026)
- Titoli da progetto per le pratiche: dopo la prima risposta (o la prima domanda del colloquio) l'IA legge l'inizio della pratica e scrive «Tipo di richiesta + oggetto – luogo» (es. «Richiesta acquisto terreno agricolo – Sant'Arpino»), poi l'app aggiunge « – Cliente». All'IA il nome del cliente non arriva (resta mascherato). `titolaPratica(pid, forza)`, campi `titAuto`, `titMan` (rinominata a mano: non si tocca più), `titNuova` (pratiche nate dall'accoglienza o «– nuova pratica» dal fascicolo).
- Pratiche già esistenti: una volta sola dopo l'aggiornamento, 8 s dopo l'apertura, riscrive i titoli delle pratiche in corso (una richiesta per pratica, una alla volta); se l'IA non risponde si ferma e riprova all'apertura dopo (`ass_titoli_ok`). Archiviate non toccate. In più: tasto «🏷️ Titolo automatico» nella pratica e «🏷️ Titoli da progetto…» in Scrivania.
- Test: `replica/test/e2e/titolo_progetto.py`.

## v162 (4 dic 2026)
- Chat e riunioni coi tecnici leggibili, un messaggio alla volta: chi arriva mentre un collega sta ancora parlando aspetta il suo turno (`V.fronte`, `sorveglia`, `svela`) e compare solo quando la voce arriva a lui. Senza voce, dopo la prima risposta i colleghi aspettano il tocco su «⏭ Avanti». L'ingresso automatico dei colleghi non interrompe più chi sta parlando (prima `rispondiIngresso` chiamava `zitto()`).
- Lettore fisso in alto stile audio WhatsApp (`#ass-lettore`, fuori dalla scheda animata): chi parla, «↪ chiamato da…», frase N di M, chi è in coda, chi sta preparando la risposta; ⏪ ⏸ ⏩ 📍, «⏭ Prossimo/Salta», ✕ ferma e mostra tutto.
- Niente scorrimento in fondo mentre il lettore lavora: si porta in vista solo l'inizio del messaggio che comincia a parlare; se scorri tu, per 6 secondi non si muove niente.
- La «🤝 Riunione con i colleghi» ora si ascolta: parere per parere e poi la sintesi.
- 🎧 Conversazione continua (facoltativa, `ass_libere`): finita la risposta il microfono si riapre da solo, una pausa di 2 secondi invia, «basta» la spegne, 12 secondi di silenzio la mettono in pausa. Usa il riconoscimento vocale del telefono (gratis).
- Test: `replica/test/e2e/lettore_turni.py`, `replica/test/e2e/lettore_mani_libere.py`.

## v162 (5 dic 2026)
- Tasto 🔑 (chiavi IA: Google, OpenRouter, Groq) sempre visibile accanto alla ricerca dello Studio. Prima c'era solo «🔑 Chiavi IA» in fondo alla lista delle pratiche di un professionista, e Francesco non lo trovava.

## v163 (5 dic 2026)
- OpenRouter, modelli gratuiti: l'app legge online l'elenco aggiornato dei modelli `:free` (12 ore in memoria, `ass_or_mod2` con `tutti` e `auto`) invece di tenerne 6 fissi. Il giro automatico prende fino a 10 modelli (niente piccoli sotto 8B, solo-codice, solo-immagini) e chiude con `openrouter/free` (OpenRouter sceglie un gratuito libero). Al massimo 6 tentativi per domanda, per non consumare le 50 richieste del giorno.
- Scelta del modello nelle chiavi 🔑: «Automatico», «Lascia scegliere a OpenRouter» o un modello preciso (`ass_omod`): quello scelto va per primo, se è occupato si passa al giro automatico. Tasti «🧪 Prova questo modello» (risposta, tempo e piano: 50 o 1000 al giorno da `/api/v1/key`) e «🔄 Aggiorna l'elenco».
- Limite di 20 al minuto: OpenRouter si ferma un minuto invece di segnare il modello come occupato per un'ora.
- Dopo la ricarica di 10 $ non serve cambiare niente: il limite sale a 1000 al giorno da solo.
- Test: `replica/test/e2e/openrouter_modelli.py`; `riserve.py` ancora verde.

## v164 (5 dic 2026)
- Pannello 🔑 chiaro: in alto «Le tue chiavi su questo telefono» con Google, OpenRouter, Groq e per ognuna ✅ salvata (con le ultime 4 lettere) o ❌ manca. Il campo di una chiave salvata dice «Salvata (…1234): incolla qui solo per cambiarla». Le riserve sono sempre aperte. Dopo Salva il pannello resta aperto con «✅ Salvata: …» (`A.okChiavi`) finché non tocchi Chiudi. Prima la chiave sembrava sparire e si vedeva solo Google.
- 📊 Consumi delle IA: per Google, OpenRouter e Groq richieste e token di oggi e del mese (`ass_uso.f`, `ass_uso.mt`, `ass_uso_mese`), limite gratuito di ognuna, chiave mancante, «limite raggiunto». Token da `usageMetadata.totalTokenCount` (Google) e `usage.total_tokens` (OpenAI). Il bottoncino 📊 si vede sempre, anche a zero.
- Test: `replica/test/e2e/chiavi_consumi.py`; `riserve.py` e `openrouter_modelli.py` ora toccano Chiudi dopo Salva.

## v165 (5 dic 2026)
- Due IA gratuite in più come riserve, dopo OpenRouter e Groq: SambaNova (`ass_skey`, https://api.sambanova.ai/v1, ~20 richieste al giorno per modello: gpt-oss-120b, DeepSeek, Llama 3.3 70B…) e Cohere (`ass_ckey`, endpoint compatibile https://api.cohere.ai/compatibility/v1, ~1000 al mese: Command A). Elenco modelli letto con la chiave (`ass_mod_<id>`, un giorno), altrimenti elenco fisso. SambaNova: limite del giorno per modello → salta solo quel modello fino a domani. Cohere: limite → ferma fino a domani.
- Se il telefono non riesce a raggiungerle (rete o blocco del browser, stato 0) si saltano per un'ora.
- Pannello 🔑: campi e stato ✅/❌ anche per SambaNova e Cohere; tasti «🧪 Prova Groq / SambaNova / Cohere». 📊 Consumi anche per le due nuove.
- Test: `replica/test/e2e/altre_ia.py`.

## v166 (5 dic 2026)
- Pannello 🔑: sotto ogni IA (Google, OpenRouter, Groq, SambaNova, Cohere) il link «🔗 Prendi la chiave sul sito» (o «Vedi o cambia la chiave sul sito» se è già salvata) alla pagina dove si crea la chiave.

## v167 (5 dic 2026)
- Menu dei modelli OpenRouter diviso in «🆓 Gratuiti» e «💰 A pagamento: servono crediti OpenRouter». A pagamento: i 3 più recenti di Claude, GPT, Gemini, DeepSeek, Llama, Qwen, Mistral, Grok, Kimi, GLM, con prezzo in $ per milione di token (domanda/risposta), dall'elenco pubblico (`ass_or_mod2.paga`). Mai nel giro automatico: si usano solo se Francesco li sceglie.
- Se il modello a pagamento scelto risponde 402/403 (niente crediti) si salta solo quel modello per 6 ore, si risponde con un gratuito e la risposta lo dice in cima (`A.notaPaga`). Prima un 402 fermava tutto OpenRouter fino a domani. La 🧪 Prova spiega «è a pagamento e non ci sono crediti».
- Test: `replica/test/e2e/modelli_pagamento.py`.

## v168 (5 dic 2026)
- Vocali a tocco, come WhatsApp: la voce dei tecnici non parte più da sola. Ogni messaggio ha in cima la sua striscia vocale (▶, avanzamento, durata stimata, «● nuovo» / «✓ ascoltato», campo `m.sentito`). Tocchi ▶ e, finito quel messaggio, continua da solo coi colleghi dopo non ancora ascoltati, fermandosi dove hai scritto tu (`ascoltaDa`, `catenaDopo`).
- I tecnici restano in ordine: dopo la prima risposta gli altri aspettano nel lettore in alto («▶» per ascoltarli in ordine, «⏭ Avanti» per leggerli). `zitto(true)` ferma senza mostrare quelli in coda.
- Impostazione «▶ Fai partire la voce da sola» (`ass_vauto`, spenta) per tornare alla lettura automatica; la 🎧 conversazione continua legge sempre da sola. `vocAuto()` sostituisce `V.on` nelle letture automatiche.
- Contrasto: tasti ▶ su #b45309 (5:1 col bianco). Classi `vn-nuovo`/`vn-sentito` (la classe globale `.nuovo` è un pallino 8×8).
- Test: `replica/test/e2e/vocali_tocco.py`; `lettore_turni.py` ora con `ass_vauto` acceso.

## v169 (5 dic 2026)
- 🧠 **Cervello dello studio** (nuova casella della griglia al posto di «Mappa», che resta come 🗺️ accanto alla ricerca): memoria comune in `ass_cervello` con Regole, Decisioni, Procedure; in sola lettura Clienti (profilo) ed Esperienza (`ass_lezioni`); Archivio (`ass_cervello_arch`, «↩️ Rimetti»). Aggiunta, modifica ed eliminazione a mano.
- Prima di rispondere ogni tecnico riceve in `istrStudio` l'INDICE dei titoli più il testo delle sole voci utili (tutte le regole, max 6 decisioni/procedure per parole in comune con la domanda): niente richieste in più. I tecnici scrivono da soli con la riga `CERVELLO: regola|decisione|procedura | titolo | testo` (max 2); stesso titolo = aggiorna e la vecchia va in archivio.
- 🌱 **Giardiniere**: una volta a settimana (25 s dopo l'avvio, quando l'IA è libera) 1 richiesta che unisce i doppioni, archivia le voci superate (vale la più recente) e riscrive quelle confuse; registro in `ass_giardiniere`; tasto «Sistema adesso».
- 🟢 **Pallini di stato**: striscia «👥» sotto la griglia (🟢 al lavoro, ◯ in coda, 🟠 aspetta te, 🔵 da leggere, ⚪ libero; tocchi il tecnico e apre la pratica), pallino anche sui nomi dei professionisti e striscia della squadra dentro la pratica. «Aspetta te» = ultimo messaggio di un tecnico con richiesta in attesa o una domanda finale (righe 📌/❓/✅ escluse); «da leggere» = risposta arrivata dopo l'ultima apertura (`p.visto`).
- Backup: aggiunti `ass_cervello`, `ass_cervello_arch`, `ass_giardiniere`. Test: `replica/test/e2e/cervello_pallini.py`.

## v170 (5 dic 2026)
- 📊 Consumi: tabella per IA (OpenRouter, Groq, SambaNova, Cohere, Google) con richieste e token di oggi, settimana (dal lunedì) e mese; barre degli ultimi 7 giorni colorate per IA; riga «🔁 Ordine» che dice chi risponde per primo (le gratuite, Google per ultima; documenti allegati e ricerca web vanno subito a Google). Storico giornaliero `ass_uso_storia` (100 giorni), al primo avvio parte dai conteggi di oggi.
- L'ordine «prima le gratuite, Google alla fine» era già quello predefinito (`ass_ordine` = "riserve") e vale anche per SambaNova e Cohere.
- Test: `replica/test/e2e/altre_ia.py` (storico finto di qualche giorno + foto `consumi_settimana.png`).

## v171 (5 dic 2026)
- Vocali puliti come WhatsApp: alla voce Gemini arriva solo il testo del messaggio (prima c'era «Leggi in italiano con tono calmo…» che a volte veniva letto ad alta voce) e niente più prologhi «Interviene…», «Parere di…», «Sintesi della riunione.», «Quadro finale.» né nella lettura automatica né toccando ▶.
- Audio Gemini senza «tic» finale: tolto il silenzio in coda e dissolvenza di 25 ms all'inizio e alla fine del suono.
- Test: `replica/test/e2e/vocali_puliti.py`.

## v172 (5 dic 2026)
- Niente più fruscio / «trtrt» in fondo ai vocali: è un difetto noto dei modelli TTS di Gemini (static/scratch in coda, segnalato sul forum Google). `pulisciAudio(f32, rate)` guarda gli ultimi 4 secondi a blocchi di 30 ms e taglia dalla fine tutto ciò che non è voce (voce = periodica, autocorrelazione > 0,6 tra 70 e 400 Hz, pochi passaggi per lo zero), lascia 80 ms dopo l'ultima vocale, toglie il silenzio e fa una dissolvenza di 40 ms. Se negli ultimi 4 s non trova voce non taglia niente. Usata anche per la voce del traduttore per gli operai.
- Test: `replica/test/e2e/audio_pulito.py` (voce sintetica + fruscio / crepitio: tagliati; voce sola e voce bassa in fondo: intatte).

## v173 (5 dic 2026)
- Prima le IA gratuite, Google per ultima, ovunque. I lavori automatici che chiedevano la ricerca web (riunione del caffè, avvisi spontanei delle novità nelle pratiche, apprendimento delle competenze) passavano sempre prima da Google: ora hanno `webFacoltativo` e provano prima le gratuite senza web; Google (con web) solo se nessuna risponde. Restano a Google per prime solo le domande con documenti allegati e la «verifica norme sul web» chiesta a mano.
- Una tantum all'aggiornamento: `ass_ordine` torna a "riserve" (`ass_ordine_173`), nel caso fosse rimasto su «prima Google».
- Test: `replica/test/e2e/ordine_gratis.py`.

## v174 (5 dic 2026)
- Annullata la parte della v173 sui lavori automatici: riunione del caffè, avvisi delle novità sulle pratiche e apprendimento tornano a usare Gemini con la ricerca web per primo (Francesco: quei lavori devono verificare le fonti sul web, vanno solo potenziati). Le domande normali restano: prima le gratuite, Google per ultima. L'opzione `webFacoltativo` resta nel codice, non usata.

## v175 (5 dic 2026)
- 💰 Nuova scheda «Vantaggi» in ogni pratica (accanto a Faldone): bonus, detrazioni, contributi, crediti d'imposta, agevolazioni, esenzioni, sconti, offerte, procedure più convenienti, con importo, perché vale, cosa fare, scadenza, cosa chiedere al cliente e link alla fonte ufficiale. La cerca Gemini con ricerca web (`vantaggi(pid)`, `p.vant`), usando anche le novità raccolte dall'app (ultimi 60 giorni, filtro OPP_RX). Senza Gemini risponde una gratuita e la scheda dice «senza verifica sul web».
- Ogni giorno (`vantaggiGiorno`, `ass_vant_g`, max 3 pratiche al giorno per non finire Gemini): prima le pratiche toccate dalle novità del giorno (smistamento), poi quelle senza scheda, poi quelle ferme da più di 6 giorni. Le voci nuove sono evidenziate (NUOVO), compare «💰 N vantaggi nuovi» in chat e sulla scheda, e parte una notifica ntfy (`notifica()`: titolo senza emoji, le intestazioni HTTP non le accettano).
- «💬 Approfondisci» manda la voce in chat al tecnico (con ricerca web); «✖ Non interessa» la toglie e non la ripropone.
- Spirito da consulente in tutte le istruzioni dei tecnici: consulenti svegli e «scaltri», propongono di loro iniziativa bonus, risparmi e alternative, anche per chi viene solo per un consiglio.
- Barra della pratica a 7 schede.
- Test: `replica/test/e2e/vantaggi.py`. `opportunita.py` fallisce già su main.

## v176 (5 dic 2026)
- Gemini ULTIMA in tutta l'app, anche nei lavori con ricerca web (caffè, avvisi sulle pratiche, apprendimento, scheda Vantaggi, «Approfondisci»). Prima l'app cerca sul web gratis (`cercaWeb`: Tavily, poi Jina; chiavi `ass_tkey`, `ass_jkey`; 6 ore in memoria) e passa i risultati alle IA gratuite nel prompt (`blocoWeb`, citazioni [W1]…); le fonti compaiono sotto la risposta come «🌐 Dal web». Se non ci sono chiavi di ricerca o non trovano niente, il lavoro va a Gemini con la sua ricerca web (la verifica non si perde mai). Solo i documenti allegati vanno subito a Gemini. Query mirate: `opz.queryWeb` (titolo della novità, vantaggio, pratica).
- Nuova IA gratuita: Z.ai GLM Flash (`ass_zkey`, https://api.z.ai/api/paas/v4, glm-4.7-flash / glm-4.5-flash).
- Pannello 🔑: Z.ai, Tavily e Jina con link, stato e «🧪 Prova la ricerca web». 📊 Consumi anche per Z.ai, Tavily e Jina.
- Scheda Vantaggi: fino a 10 pratiche al giorno (prima 3); «verificata sul web» solo se ci sono fonti.
- Istruzioni dei tecnici: si adattano al cliente e al suo problema, semplice o complesso, come in un vero ufficio.
- Test: `replica/test/e2e/web_gratis.py`.

## v177 (5 dic 2026)
- Tolta del tutto la sezione «📣 Farsi trovare» (profilo Google, parole chiave, checklist, link recensioni): lo studio non ha presenza online e l'app serve solo al lavoro. Tolti anche `renderFarsi`, `SERVIZI`, `CHECK_G`, `A.farsi` e la frase sulle recensioni in «Pratica conclusa». Le vecchie chiavi `ass_citta`, `ass_checkg`, `ass_recensioni` restano sul telefono ma non sono più lette.
- Al suo posto, nella griglia 3×3 dello Studio, c'è 🗺️ Mappa (prima era il bottoncino accanto alla ricerca, ora tolto).
- Test: `frasi_orari_farsi.py` controlla che la voce non ci sia più; `barra_studio.py` prova Cervello al posto di Farsi trovare.

## v178 (5 dic 2026)
- 🗺️ Mappa potenziata. Dallo Studio si apre sulla posizione GPS del telefono; nelle pratiche va su particella → punto salvato (`imm.coord`) → indirizzo → comune, e se la pratica non ha luogo parte dal GPS. Se il GPS non risponde resta l'ultimo punto guardato.
- Puntino blu che segue (watchPosition, cerchio di precisione) finché la mappa è aperta; spostando la mappa col dito smette di seguire, «📍 Dove sono» riprende.
- Strati nuovi: 🛰️ Satellite (Esri World Imagery), ⚠️ Frane e alluvioni (ISPRA IdroGEO, sinacloud ArcGIS: PAI frane e pericolosità idraulica) con lettura del livello nel punto toccato (identify), 📁 Pratiche (spille, tocco → «Apri la pratica»), 📷 Foto del sopralluogo con GPS.
- Pannello del punto: «📌 Salva questo punto nella pratica» (`imm.coord`, `imm.coordDa` gps/mappa, fatto con link Maps), 🚶 Street View, 🏛️ Vincoli paesaggistici (link SITAP: il WMS del MiC è solo http, non si può mostrare nella PWA).
- Test: `replica/test/e2e/mappa_gps.py`.

## v179 — Riqualificazione grafica (5/12/2026)
- Regole prese dalla skill open source «unslop» di Damir Sokolovsky (@heydamir, CC BY 4.0): via le emoji usate come icone, superfici grigie con un solo accento, pesi 400-600, niente etichette MAIUSCOLE spaziate, conteggi in carattere mono.
- `docs/icone.js` (nuovo): ~190 icone Lucide (ISC) e una mappa emoji→icona; un MutationObserver sostituisce le emoji in tasti, chip, titoli ed etichette in tutta l'app. Le emoji restano solo nel testo dei messaggi in chat (`.ass-a`, `.ass-u`, `.msg`, tranne la riga di chi parla e i bottoni). Pallini colorati 🟢🔴🟠… → puntini CSS. Emoji senza icona: tolte se c'è altro testo, lasciate se sono da sole. Per aggiungere icone: `replica/icone/mappa_icone.py` (emoji → nome Lucide), poi `npm pack lucide-static`, scompatta e `python3 replica/icone/genera_icone.py <cartella icons> docs/icone.js`.
- `theme.js`: superfici quasi neutre (saturazione = 10% di quella del tema), il colore scelto resta nell'accento.
- `style.css`: pesi 700-900 → 600, maiuscole spaziate → testo normale, blocco «v179» in fondo (griglia Studio su un'unica scheda, ricerca con lente, contatore e 🔑 come bottoni quadrati, numeri tabellari).
- Testi: «Vedi tutti/Chiudi» al posto di ▼/▲ nella riga dei tecnici, aiuto dell'Accoglienza più corto, segnaposto della ricerca senza emoji.

## v180 — Idee prese da ECC (6/12/2026)
Spunti dal toolkit open source ECC di affaan-m (github.com/affaan-m/ECC, licenza MIT): regole e schemi, non codice copiato.
- 🔍 **Doppio controllo** (da «santa-method»): `doppioControllo(testo, {fonti, evita, queryWeb, max})` fa ricontrollare i fatti (norme, importi, scadenze, in vigore oggi) a una SECONDA IA DIVERSA (`opz.evita` toglie il fornitore che ha scritto dal giro delle gratuite), con la ricerca web. Esito `m.ctrl = {esito: ok|dubbio|errore, punti, mod}` mostrato sotto il messaggio. Automatico sugli avvisi delle novità (`opz.novita`/`opz.doppio` in `invia`) e su ogni voce della scheda Vantaggi (`v.ctrl`, `v.ctrlN`): le voci in dubbio non fanno partire notifiche. A mano: tasto «🔍 Doppio controllo» sotto le risposte lunghe. Si spegne nel 📊 contatore (`ass_doppio`).
- 🚦 **Avvisi a tre livelli**: la segreteria dello smistamento scrive `Pn | Nn | urgente|attenzione|info | perché`; `avvisoAuto(p, n, perche, liv)`, etichetta in chat (`m.liv`). `notificaLivello`: urgente = ntfy Priority 5 (suona), attenzione = Priority 2 (arriva in silenzio), info = niente notifica. Vantaggi: urgente solo se una voce confermata scade entro 30 giorni (`scadeEntro`).
- 🧭 **Fatti separati dalle opinioni** (da «research-ops»): nelle istruzioni dei tecnici il blocco «🧭 Su cosa si basa» con 📎 fatti con fonte e data / 👤 detto dal cliente / 💭 deduzioni / 👉 consiglio (non nei documenti da consegnare).
- 🎯 **Fiducia** (da «continuous-learning»): `fid` da 0 a 1 su voci del cervello e lezioni (`fidDi`: tecnico 0,5, titolare 0,9). Riscritta uguale da un tecnico +0,1; 👍 +0,2; 👎 −0,3, sotto 0,3 bocciata (cervello: in archivio «bocciata da te»; lezione: non più usata). `istrCervello` ignora le bocciate e segna «DA CONFERMARE» sotto 0,6. Lezione a 0,8 → `promuoviLezioni()` la copia come procedura del cervello (`daLez`). Il Giardiniere archivia le voci con fiducia bassa da più di 14 giorni e promuove le lezioni.
- ⚖️ **Decisione a 4 voci** (da «council»): tasto accanto a Riunione; `quattroVoci(testo)`: A favore, Scettico, Pratico, Rischi, ognuna senza leggere le altre (`senzaStoria`) e con il giro delle IA gratuite ruotato (`opz.giro`), poi «⚖️ Consiglio finale» del coordinatore (accordo, disaccordo e chi ha ragione, cosa farebbe cambiare idea, primi passi). 5 richieste. Messaggi con `m.voce`.
- ⚠️ **Lavori automatici non riusciti** (da «silent-failure-hunter»): `problema(dove, e)` scrive in `ass_problemi` (30 voci) i fallimenti che prima sparivano in silenzio (smistamento, vantaggi, giardiniere, studio quotidiano, apprendimento, doppio controllo); elenco nel 📊 contatore con «Ho visto, svuota».
- Test: `replica/test/e2e/idee_ecc.py` (tutto il giro con IA finte), `replica/test/guardia_web.py` (senza browser: fallisce se un lavoro automatico perde la ricerca web, l'errore della v173), `replica/test/e2e/ogni_tasto.py` (preme uno per uno i tasti di ogni sezione dello Studio e di ogni scheda della pratica e segnala errori JavaScript: 476 tasti, nessun errore), `replica/test/dopo_pubblicazione.py <versione>` (dopo il push: controlla che GitHub Pages abbia pubblicato quella versione, che tutti i file rispondano e che l app si apra senza errori).
## v181 — Idee dai repo SignuDoc, claude-chief-of-staff, anatomy (6/12/2026)
- ☀️ **Buongiorno dello studio** (`buongiorno()`, in cima allo Studio una volta al giorno, «Letto ✓» → `ass_bg_letto`): da fare oggi e scaduti, domani, vantaggi nuovi per i clienti, pratiche in attesa del cliente, pratiche ferme da più di 7 giorni, clienti da risentire, obiettivi. Tutto calcolato sul telefono, nessuna richiesta all'IA.
- 💤 **Clienti da risentire** (`dormienti()`): clienti senza pratiche aperte e senza contatti da più di 180 giorni (ultimo contatto = pratica mossa più di recente, `c.sentito`, oppure data di creazione ricavata dall'id). In Rubrica e nella scheda del cliente: «💡 Cosa possiamo proporgli?» (`ideeDormiente`, ricerca web come i Vantaggi, nome del cliente sostituito da [cliente] prima di mandarlo all'IA, risultato in `c.idee`), 📞/✉️, «✅ L'ho sentito», «💤 Tra 3 mesi» (`c.dormeFino`).
- 🎯 **Obiettivi dello studio** (`ass_obiettivi`): si scrivono nel Cervello (o dal Buongiorno) e finiscono nelle istruzioni di tutti i tecnici (`istrObiettivi()` dentro `istruzioni()`).
- ✍️ **Firma col dito dei documenti preparati** (Faldone → ✍️ accanto a ogni elaborato; `apriFirmaDoc`, id/classi `ass-fdoc*` per non scontrarsi con la firma del verbale di sopralluogo in attrezzi.js): nome e ruolo, consenso, una o più firme, PDF con pagina delle firme, data e ora, impronta SHA-256 del testo; salvato nel Faldone («Contratti e atti») e scaricato; elaborato segnato `m.firmato`, stato «✍️ Firmato». È firma elettronica semplice: non vale per le istanze agli enti (serve la firma digitale qualificata).
- 🖼️ **Schede illustrate per i clienti** (`docs/schede.js`, Altro → Schede illustrate): cappotto termico, pompa di calore, fotovoltaico con batteria; disegni isometrici che cambiano coi cursori e numeri presi dallo stesso piccolo modello (stime indicative, ipotesi scritte sotto ogni scheda). «Condividi l'immagine» crea un PNG.
- Test: `replica/test/e2e/buongiorno_firma_schede.py`.
## v182 — OmniRoute come prima IA gratuita (6/12/2026)
- 🔀 **OmniRoute** (github.com/cheaper-inference/OmniRoute, MIT): router che va acceso sul telefono (Termux: `npx -y omniroute@latest`) o su un PC; mette insieme i piani gratuiti di tanti servizi collegati nel suo pannello. Non è un servizio online: senza server acceso non risponde.
- Chiavi in localStorage: `ass_wurl` (indirizzo, es. `localhost:20128`, `omniURL()` aggiunge http:// e /v1), `ass_wkey` (chiave del suo pannello API Keys, facoltativa), `ass_wmod` (modello, predefinito `auto`).
- Ordine in `rispondiRiserve`: OmniRoute per primo, poi OpenRouter, Groq, SambaNova, Z.ai, Cohere; Gemini sempre ultima. Spento (errore di rete) → saltato 5 minuti; 502/503/429 (nessuna IA libera) → saltato 15 minuti.
- Pannello 🔑: riga di stato, sezione con istruzioni (CORS: aggiungere l'indirizzo dell'app nel pannello di OmniRoute; Chrome può chiedere il permesso per la rete locale), «🧪 Prova OmniRoute»; consumi 📊 con la riga OmniRoute.
- Test: `replica/test/e2e/omniroute.py`.
## v183 — Le IA gratuite di OmniRoute direttamente dal telefono (6/12/2026)
- Francesco non ha PC e non vuole Termux: le IA gratuite dell'elenco di OmniRoute (open-sse/config/freeModelCatalog.data.ts e registry/*) chiamate direttamente dall'app, tabella `EXTRA` in assistenti.js.
- Senza chiave (attive da subito, casella `ass_libere`, predefinita sì): **Kilo** (api.kilo.ai/api/gateway, `kilo-auto/free`) e **OVHcloud** (oai.endpoints.kepler.ai.cloud.ovh.net, gpt-oss-120b, 2 al minuto per modello). Con chiave gratuita senza carta: **Requesty** (`ass_rkey`, ~200/giorno), **NVIDIA** (`ass_nkey`), **SEA-LION** (`ass_lkey`); Kilo accetta anche una chiave (`ass_kkey`).
- Giro: OmniRoute → OpenRouter → Groq → Kilo → Requesty → NVIDIA → SambaNova → Z.ai → SEA-LION → Cohere → OVHcloud → Gemini ultima. Se un servizio blocca le chiamate dal browser (CORS) l'app lo salta per un'ora da sola; «🧪 Prova» per ognuno.
- Con le IA senza chiave `haIA()` è vero anche senza chiavi: l'app funziona appena installata. I test vecchi mettono `ass_libere=false`.
- Non aggiunte: Cloudflare Workers AI (serve ID account e la sua API non accetta chiamate dal browser), Pollinations e LLM7 (piano gratuito chiuso secondo l'elenco OmniRoute), rivenditori poco noti.
- Test: `replica/test/e2e/ia_gratis_omniroute.py`.
## v184 — OpenRouter e OmniRoute al massimo, tutto dentro l'app (6/12/2026)
- Francesco usa solo il telefono (S25 Ultra) e non vuole Termux: la sezione OmniRoute-server (indirizzo/chiave/Termux) è nascosta, compare solo se `ass_wurl` è già impostato. «OmniRoute» nell'app = il gruppo `EXTRA` (Kilo, Requesty, NVIDIA, SEA-LION, OVHcloud), con le righe «🔀 OmniRoute · …» nel pannello 🔑.
- Giro: OpenRouter → OmniRoute dentro l'app (Kilo → Requesty → NVIDIA → SEA-LION → OVHcloud) → Groq → SambaNova → Z.ai → Cohere → Gemini ultima.
- Al massimo: OpenRouter fino a 16 modelli gratuiti nel giro automatico e 8 tentativi per domanda (`OR_TENTATIVI`); Kilo e OVHcloud leggono online tutti i loro modelli gratuiti (`modelliEx`, `ass_mod_kilo`/`ass_mod_ovh`, 1 giorno, max 8, niente modelli a pagamento/piccoli/immagini). Kilo con 429 si salta 2 minuti (limite sull'account).
## v185 — Pannello chiavi semplice (6/12/2026)
- `schermataChiave()` riscritta: «🔑 Chiavi delle IA» con riepilogo «N attive su 13» e una scheda per ogni IA (`.ass-kcard`, bordo verde se attiva, rosso se manca), nei gruppi ① OpenRouter, ② OmniRoute dentro l'app, ③ Altre gratuite, ④ Ricerca web, ⑤ Google Gemini ultima.
- Chiave mancante: campo aperto + «🔗 Prendi la chiave gratis». Chiave presente: «🔒 Chiave già inserita (finisce con …1234)» + «✏️ Sostituisci» (`data-ass-kcambia`) che apre il campo; la nuova sovrascrive al Salva. Kilo/OVHcloud: «Attiva senza chiave».
- «🧪 Prova» in ogni scheda, esito nella scheda stessa (`#ass-esito-<id>`). Salva fisso in basso (`.ass-ksalva`). Ordine, modello OpenRouter, IA senza chiave, OmniRoute-server (solo se già impostato) e «togli chiavi» in «⚙️ Impostazioni avanzate».
- Gli id dei campi sono gli stessi di prima (`#ass-key`, `#ass-okey`, `#ass-<k>`…): il salvataggio non è cambiato. Test: `replica/test/e2e/pannello_chiavi_semplice.py`; test vecchi aggiornati (`.ass-box` al posto di `.ass-docs`, `.ass-klink`).
## v186 — «🧪 Prova tutte le IA» (6/12/2026)
- Francesco aveva messo le chiavi ma non capiva quali funzionassero. In cima al pannello 🔑 il tasto «🧪 Prova tutte le IA» (`provaTutte()`): prova una dopo l'altra OpenRouter, Kilo, Requesty, NVIDIA, SEA-LION, OVHcloud, Groq, SambaNova, Z.ai, Cohere, ricerca web e Google (`provaGoogle()`, legge l'elenco dei modelli), scrive l'esito in ogni scheda e un riepilogo «✅ Funzionano / ❌ Non funzionano (motivo) / ⚪ Senza chiave».
- Esiti salvati in `A.esiti` e `A.ptRis` perché lo Studio si ridisegna durante la prova. Il riconoscimento guarda la frase («funziona», «risponde in») e non l'emoji, che l'app trasforma in icona.
- OVHcloud (e ogni IA senza campo) mostra «🔓 Non serve nessuna chiave: è già pronta». Google ha il suo «🧪 Prova».
## v187 — Idee dai repo freellmapi, free-claude-code, ponytail, graphify (6/12/2026)
- 🟪 **LLM7** (api.llm7.io/v1) nella tabella `EXTRA`: risponde senza account con la chiave finta `anon: "unused"` (circa 10 al minuto); token gratuito via email (token.llm7.io) in `ass_mkey`. Modelli: gpt-oss, gemma4:31b, minimax-m2.7. CORS dal telefono non verificato: se bloccato l'app la salta un'ora come le altre.
- 🧠 **Giro che impara** (freellmapi): `voto(id, ok, ms)` salva gli ultimi 20 esiti per IA in `ass_voti`; `punteggio()` = affidabilità degli ultimi 7 giorni, poi velocità. In `rispondiRiserve` OmniRoute-server e OpenRouter restano per primi (scelta di Francesco), le altre si ordinano per punteggio, Gemini sempre ultima. Interruttore `ass_impara` nel 📊 contatore, con la tabella «🏆 Chi risponde meglio».
- 🎯 **Lavori leggeri** (free-claude-code, mappa per livelli): `opz.leggero` (giardiniere, traduttore per gli operai, regia della chat, coordinatore che sceglie i colleghi della riunione) mette OpenRouter in fondo, così le sue 50 richieste restano per pareri, vantaggi e lavori con il web.
- 🔑🔑 **Più chiavi per la stessa IA**: `ass_piu = { okey|gkey|skey|zkey|ckey|<chiavi EXTRA>: [ ... ] }` (max 4 in più); nel pannello 🔑 «➕ Aggiungi un'altra chiave» sotto una chiave già inserita, «🗑️ Togli». Ogni chiave è un giro a sé con id `groq#2`; i salti per chiave (`salta[idk]`) e per modello (`idk|modello`) sono separati, così la 2ª chiave entra quando la 1ª finisce le richieste del giorno.
- ✂️ **Richieste più corte** (free-claude-code/Headroom, ponytail): `accorcia()` dentro `formatoOAI` (solo IA gratuite): spazi doppi tolti, messaggi vecchi della chat oltre 1500 caratteri accorciati, sopra 90 mila caratteri via i più vecchi; istruzioni e domanda intere. Conteggio in `ass_corto_ris`, interruttore `ass_corto`.
- 🕸️ **Mappa dei collegamenti** (graphify, `docs/rete.js`, Altro → Mappa dei collegamenti): clienti, pratiche, comuni, vantaggi e novità segnalate; linea piena = 📎 scritto nei dati, tratteggiata = 💭 dedotto dall'IA (con «ricontrollato» o «in dubbio» dal doppio controllo). «💡 Collegamenti da sfruttare»: vantaggi e novità che valgono per più pratiche, comuni con più lavori. Tocco su un pallino = dettaglio; «Apri la pratica» (`window.apriPraticaStudio`). Nessuna richiesta all'IA.
- 🐞 Corretto: la voce «mani libere» usava la stessa casella `ass_libere` delle IA senza chiave (dire «basta» le spegneva, e averle accese faceva partire l'ascolto continuo). Ora la voce usa `ass_mani_libere`; una sola volta (`ass_libere_fix187`) un vecchio `ass_libere=false` viene tolto. I test vecchi mettono anche `ass_libere_fix187`.
- Non preso: i modelli gratuiti di OpenCode Zen funzionano solo dentro OpenCode. ui-ux-pro-max: da usare più avanti con unslop per la grafica.
- Test: `replica/test/e2e/idee_repo_ia.py` (porta 8794).
## v188 — IA che davano ❌ nel «Prova tutte» (6/12/2026)
- Dal telefono di Francesco: Groq ❌ «llama-3.3-70b-versatile does not exist», LLM7 ❌ «Model 'gpt-oss' unavailable»; Kilo, NVIDIA, SambaNova, Z.ai ❌ senza collegamento (CORS: i loro siti non accettano chiamate da un'app nel browser).
- Groq: elenco dei modelli letto online (`modelliGroq`, `ass_mod_groq`, preferenze `GROQ_PREF`), riserva aggiornata senza llama-3.3. LLM7: `online` con chiave finta «unused» anche per /models.
- «🧪 Prova» di ogni IA: se il primo modello non esiste più (404/400/«not exist/unavailable») prova i 2 successivi, così una chiave buona non sembra rotta. Prova di Groq e delle EXTRA online rilegge sempre l'elenco.
- «Prova tutte»: nuovo gruppo «🚫 Bloccate dal sito» (non dipende dalle chiavi) separato dai veri errori.
- Test: riserve.py ora risponde anche al GET /models di Groq.
## v189 — 🌉 Ponte Cloudflare per le IA bloccate (6/12/2026)
- Kilo, NVIDIA, SambaNova e Z.ai rifiutano le chiamate dal browser (CORS). Soluzione senza carta: un Cloudflare Worker gratuito (100.000 richieste/giorno) che Francesco crea dal telefono. Codice in `replica/ponte-cloudflare.js` (copiato dall'app con l'origine giusta, `codicePonte()`): inoltra SOLO verso quei 4 siti, SOLO dall'origine dell'app (altrimenti 403), passa solo Authorization/Content-Type/Accept, non salva niente; la radice risponde `{"ponte":"Super Agente"}`.
- App: `ass_ponte` (indirizzo .workers.dev); `conTempo` passa da `viaPonte(url)`, che riscrive `https://<host>/…` in `<ponte>/<host>/…` solo per `PONTE_IA`. Scheda «🌉 Ponte Cloudflare» nel pannello 🔑 con guida in 5 passi, «📋 Copia il codice del ponte», «🔗 Apri Cloudflare», «🧪 Prova» (`provaPonte`, salva l'indirizzo e toglie i salti di quelle 4 IA). «Prova tutte» prova prima il ponte.
- Test: `replica/test/e2e/ponte_cloudflare.py` (nessuna chiamata diretta ai 4 siti quando il ponte c'è).

## v190 (6 dic 2026) — chat dei tecnici: non si perde più niente
- Causa del «non ha salvato niente»: il messaggio dell'utente si salvava solo DOPO la risposta dell'IA; se nessuna IA rispondeva andava perso. Ora si salva subito (att→nr), con ⚠️ e tasto 🔁 Riprova (data-ass-riprova); la cronologia per l'IA esclude i messaggi senza risposta.
- Salvataggio di riserva senza IA (ricordaRichiesta): richiesta del cliente nelle note e come FATTO nella memoria della pratica, anche dentro una pratica già aperta; titolo di riserva pulito (titoloRiserva, niente «Un nuovo cliente, mi chiamo .»).
- Nome cliente riconosciuto anche se dettato tutto minuscolo («mi chiamo giuseppe esposito»). Comune: il nome della via non vale più come Comune («via Roma 12 a Marcianise» → Marcianise), la mappa usa il Comune già noto.
- IA gratuite: JSON letto anche se scritto storto (jsonDa/jsonOk, 5 punti), colloquio scritto a parole → domande prese dalle righe con «?»; righe-comando con elenchi/grassetti normalizzate (normTag); FATTO letto anche come «- **Fatto:**».
- Regole: MEMORIA obbligatoria (almeno un FATTO: col problema quando il cliente si presenta o dà l'incarico), «È UNA CHAT VERA, come WhatsApp», «ESECUTORE VINCENTE» con «👉 La mia proposta:». Memoria del discorso: ultimi 12 messaggi + DISCORSO PRECEDENTE (vecchi messaggi dell'utente, senza IA). Note della pratica mascherate prima di andare all'IA.
- Opportunità della regia: non più un banner da interpretare; il tecnico giusto (opp_chi) la sviluppa da solo come proposta concreta (opzione ass_proposte, sì di default), con verifica web.
- Test: e2e/salva_nuovo_cliente.py (25 controlli), e2e/proposte_auto.py. Giro completo: 17 test falliscono già sulla versione precedente (selettori vecchi, es. #ass-key), nessuno rotto da v190.

## v191 — Il titolare e i tecnici che «ci ripensano a casa» (6/12/2026)
- Istruzioni dei tecnici: blocco «IL TITOLARE» (chi scrive è il capo dello studio, porta i clienti, «Ragazzi, buongiorno, nuovo cliente» → risposta da riunione). Nome facoltativo in ass_titolare (Cervello → Obiettivi → «👔 Il titolare sei tu»).
- Studio fuori orario (studioSerale/seraPratica): per ogni pratica aperta il tecnico studia con ricerca web, ne parla con una persona di casa con un altro mestiere (CERCHIA per figura, es. ingegnere → moglie commercialista) e confronta con le decisioni prese. JSON → messaggio 🌙 nella chat della pratica (m.serale) con «👉 La mia proposta», doppio controllo, notifica ntfy; p.sera per il Buongiorno (blocco «🌙 Portato da casa») e per la chat (istrSera). Nessuna novità → p.sera.nulla.
- Ritmo: a ogni apertura e ogni 30 minuti con l'app aperta, 2 pratiche per giro, ogni pratica al massimo una volta ogni 20 ore (ass_sera_g, interruttore ass_sera). Prossimo passo: ufficio H24 su Cloudflare (Worker con cron + KV, copia anonima delle pratiche) approvato da Francesco.
- Test: e2e/studio_titolare_serale.py.

## v192 — Ufficio H24 su Cloudflare (6/12/2026)
- Francesco ha detto sì (6/12) a una copia ANONIMA delle pratiche aperte su Cloudflare. Stesso Worker del ponte (replica/ponte-cloudflare.js, copiato dall'app in PONTE_CODICE): KV «STUDIO» + Cron ogni ora. Endpoint /studio/sync|risultati|presi|ora con password ass_h24_pw (la prima sync la fissa).
- Ogni ora il Worker sceglie la pratica ripensata da più tempo (max 1 volta ogni 20 ore), ricerca web Tavily/Jina, IA gratuite in ordine (OpenRouter, Requesty, Groq, Kilo, NVIDIA, SambaNova, Z.ai, Cohere, SEA-LION, OVH, LLM7, Gemini ultima con google_search), doppio controllo con un'altra IA, notifica ntfy (JSON, priorità 3, 5 se urgente; niente notifica se il controllo ha dubbi).
- App: preparaSera/applicaSera condivisi fra telefono e Worker; h24Sync (avvio, ogni 10 min, all'uscita dall'app), h24Ritira; studio locale saltato se l'ufficio ha lavorato nelle ultime 3 ore. Scheda «🏢 Ufficio sempre acceso» nel pannello 🔑 sotto il ponte, con i 3 passaggi.
- Anche le chiavi IA vanno nel KV del suo account (servono al Worker). Test: e2e/ufficio_h24.py; il Worker è provato in node con fetch finto.
- v193: password dell'ufficio confrontata a tempo costante, attesa di 1,5 s sui tentativi sbagliati, «lavora adesso» al massimo ogni 10 minuti; nessun indirizzo del Worker restituisce le chiavi.
- v194: tasto «🔍 Controlla l'ufficio» (ponte, memoria STUDIO, password, pratiche ricevute, giri e Cron, ultimo errore). Il codice del Worker non è cambiato. 6/12 SambaNova ora chiede la carta: Francesco non la vuole.
- v195 (6/12): notifiche divise in due canali ntfy. 📰 NOTIZIE = secret NTFY_TOPIC (fetch.py, atti.py, riepilogo, e ora anche agenti.py: novità ufficiali, bandi, norme modificate, scadenze, riunione). 🏢 STUDIO = topic_avvisi (solo app e Worker: studio fuori orario, vantaggi, avvisi dei tecnici).
- v196 (6/12): formato UNICO delle notifiche (scripts/notifica.py = schedaNtfy in assistenti.js = Worker): titolo «emoji Tipo · oggetto», righe, «👉», «— fonte», tocco = fonte o pratica (?vai=pratica:ID / notizie / studio), pulsanti «🔗 Leggi la fonte» e «📱 Apri nell'app». Titoli delle pratiche senza nome del cliente (titoloAnon): il canale ntfy è leggibile da chi ne conosce il nome, che sta nel repo pubblico. Prova: workflow «Prova notifiche» (a mano).
- v197 (6/12): tolte su richiesta di Francesco SambaNova (chiede la carta), LLM7 e OVHcloud (limiti finiti) da app, prova, pannello 🔑, ponte e Worker; chiavi vecchie cancellate una volta (ass_tolte197). Giro: OpenRouter → Kilo, Requesty, NVIDIA, SEA-LION → Groq → Z.ai → Cohere → Gemini ultima (+ modello sul telefono). Test superati da questa scelta: altre_ia.py (campo SambaNova), ia_gratis_omniroute.py (OVH), idee_repo_ia.py (parte LLM7).

## v198 (6 dic 2026) — chat veloce e che non perde niente, anche ad app chiusa
- Cause della lentezza: le IA si provavano una alla volta con attesa fino a 90 s ciascuna; gli elenchi dei modelli (OpenRouter, Kilo, Requesty, NVIDIA, SEA-LION, Groq, Cohere) si leggevano uno dopo l'altro prima di ogni domanda e, se non rispondevano, si riprovavano a ogni messaggio (15-20 s ciascuno).
- Ora: GARA tra IA in rispondiRiserve (dopo 10 s senza risposta parte in parallelo un'IA di un altro fornitore, vince la prima, l'altra viene fermata; 20 s per i lavori leggeri; niente gara per documenti lunghi, opz.lungo), attesa massima 45 s (90 s per documenti), elenchi modelli letti insieme (Promise.all) e quelli che non rispondono saltati per 30 minuti (modKO). Annulla ferma tutte le chiamate (A.ctrls).
- Messaggi: anche quelli in coda (A.attesa) si salvano subito in chat (m.coda) e la coda riusa lo stesso messaggio (opz.uD, niente doppioni). All'apertura e a ogni ritorno nell'app riprendiSospesi rimanda da solo i messaggi rimasti senza risposta (att/coda). Il messaggio d'apertura del colloquio è salvato con att.
- Ufficio H24 (Worker, codice da ricopiare su Cloudflare): /studio/chat riceve con sendBeacon (testo semplice, password nel corpo) la domanda anonima quando l'app va in secondo piano (h24Affida, msgs presi da rispondiGemini via opz.chatD, max ~56 KB); il Worker prova subito per ~25 s con le IA più veloci (Groq, Cohere, Requesty), altrimenti al giro dell'ora (scheduled → chatInSospeso); risultato in KV «chatris», notifica ntfy «💬 Risposta pronta» (canale Studio) che apre la pratica. L'app la ritira (h24Ritira → rispostaUfficio, con FATTI) e la cancella con /presi; se l'app finisce prima, dice all'ufficio di lasciar perdere. GET / risponde chat:true → ass_h24_chatok.
- Test: e2e/chat_veloce_sospesi.py (async playwright, IA lente simulate), test/worker/chat_ufficio.mjs (Worker in node con KV e fetch finti).

## v199 (7 dic 2026) — grafica rifinita con i repo di design
- Studiati 11 repo segnalati da Francesco. Usati come regole (non installati nell'app): emilkowalski/skills (MIT: curve ease-out decise, tocco 100-160 ms, cassetto iOS, mobile-native), pbakaus/impeccable (Apache 2.0: modalità «app da lavoro», tasti secondari quieti, rilevatore automatico `impeccable detect`). Scartati per l'app: penpot e Fooocus (programmi pesanti, Fooocus serve un PC con scheda NVIDIA), astryx/kokonutui/bklit-ui (React), motion/anime (non servono: CSS e Web Animations del browser fanno lo stesso a 0 KB), taste-skill (siti vetrina), design-extract (estrae lo stile da siti altrui).
- style.css: niente più rimbalzo nelle animazioni (--spring ora ease-out), schede che entrano insieme in 200 ms, pressione uniforme scale(.97), pannelli col movimento del cassetto, touch-action:manipulation, grandezze di testo da 40 a 20 valori, raggi ridotti a 4/10/14/20/26.
- Chat: tasti sotto le risposte piccoli, a contorno, allineati a sinistra; barra sezioni della pratica senza testo che si vede nella fessura.
- Buongiorno: «Letto» in alto a destra, obiettivi su una riga pulita.
- icone.js: ⬇ ▶ ⏸ ⏭ ✖ diventano icone a linee.
- Test: giro_schermate.py 0 problemi chiaro e scuro.

## v200 (7 dic 2026) — idee dalla ricerca su GitHub fatta da Claude
- ☁️ IA di Cloudflare nel Worker del ponte (associazione «Workers AI» chiamata AI, piano gratis ~10.000 neuroni/giorno): /cf/v1/chat/completions e /cf/v1/models (formato OpenAI, password dell'ufficio come Bearer se il KV ha la pw), /cf/trascrivi (Whisper large v3 turbo, WAV 16 kHz a pezzi di 4 minuti). Modelli: gemma-4-26b (vede le foto), glm-4.7-flash, nemotron-3-120b (kimi e glm-5.2 sono solo a pagamento da 7/2026). L'ufficio H24 la usa subito dopo OpenRouter (anche senza chiavi). App: fornitore «Cloudflare» (ass_cf_ok dal GET / del ponte, ass_cf per spegnerla), con foto allegate va per prima e riceve le immagini (msgsV in formatoOAI); 429 → saltata fino a domani, 404 → ass_cf_ok=false. Scheda nel pannello 🔑 e passo 4 nel pannello dell'ufficio; dettatura «☁️ Whisper grande su Cloudflare» (dett_motore=cloudflare, ricade su Whisper locale).
- 📱 IA vera sul telefono: web-llm 0.2.89 (Apache 2.0) in docs/vendor/webllm (minificato+gzip), Locale.M.grande = Qwen3.5-4B-q4f16_1-MLC (2B se poca memoria grafica), contesto 4096 token: riceve solo l'essenziale della pratica. Usata quando nessuna IA online risponde (rispondi → Locale.genera). Tasto «🧪 Prova l'IA sul telefono».
- ⚖️ Sentenze: scripts/sentenze.py + workflow sentenze.yml (ogni giorno 6:41 UTC): OpenGA (CKAN, JSON per anno) di TAR Napoli, TAR Salerno, Consiglio di Stato, filtrate per temi dello studio; testo da mdp.giustizia-amministrativa.it (dispositivo + estratto). docs/data/sentenze.json → app.js le unisce alle notizie (ultimi 120 giorni, id «sent-…», tipo ufficiale, aree legale+tema): citate dai tecnici, opportunità e abbinamenti con le pratiche. Idea da SimonBerg255/gov-it-legal-mcp (MIT).
- 📜 normeRecenti(): se domanda o note citano una norma del registro Normattiva (norme.json) cambiata negli ultimi 2 anni o abrogata, il tecnico lo sa nel contesto.
- 📝 Moduli compilati (idea pdfme, MIT): tasto 📝 accanto ai PDF del Faldone; pdf-lib legge le caselle (testo, spunte, scelte, menu), l'IA risponde con segnaposto (mai dati personali), l'app riempie e salva «… - compilato.pdf». PDF senza caselle: messaggio che chiede la versione compilabile.
- Test: e2e/idee_github.py (17 controlli), test/worker/ia_cloudflare.mjs. Già rotti prima di v200: faldone.py (selettore), idee_ecc.py («notifica urgente Priority 5»).

## v201 (7 dic 2026) — sentinelle, capo dei tecnici, regole per Claude
- 🛰️ Sentinelle (idea changedetection.io, Apache 2.0, rifatta in piccolo): scripts/sentinelle.py + sentinelle.yml (ogni 3 ore, minuto 17). 9 sentinelle e 57 pagine: Comune e Provincia di Caserta (home, albo, edilizia, bandi, trasparenza), albi di 12 comuni vicini, Regione/BURC/portale sismica/Autorità di bacino/ARPAC/Soprintendenza/ACER, Agenzia Entrate (provvedimenti, circolari, risoluzioni, catasto, OMI), INPS, ENEA, GSE, incentivi.gov, INL, INAIL, ANAC, Camera di Commercio, Sviluppo Campania, Invitalia, VVF, Ordini di Caserta, CNI, CNG, Tribunale SMCV, Sister, impresainungiorno, Italia Semplice, CSLP. Con «segui» trova da sola il link dalla home (riprova ogni 7 giorni o se sparisce). Impronte delle righe in .sentinelle/stato.json nella cache di Actions (non nel repo); primo giro = base; >60 righe nuove = pagina rifatta, nuova base. Filtro edilizio sugli albi. Uscita docs/data/sentinelle.json (cambi ultimi 60 giorni, stato di ogni pagina). Notifiche: tipo «sentinella» in notifica.py, canale 📰 Notizie, max 6 a giro. Il sandbox non raggiunge i siti PA: gli indirizzi si verificano al primo giro (pagine 🔴 nel pannello).
- App: docs/sentinelle.js (Altro → Sentinelle: cambiamenti con link ai PDF, filtro per sentinella, stato delle pagine) e cambiamenti degli ultimi 30 giorni uniti a state.news (id «sen-…», tipo ufficiale, sentinella:true) così i tecnici li abbinano alle pratiche.
- 🧑‍💼 Capo dei tecnici (idea di Francesco): pagellaTecnici() (ultimo studio, pratiche guidate/in squadra, proposte serali utili, fiducia delle lezioni, errori, pratiche ferme → voto 0-100); capoGiro() una volta al giorno (25 s dopo l'apertura): manda a studiare chi non studia da più di 3 giorni, poi un'IA leggera riceve pratiche ANONIME e tecnici e risponde con priorità 1-3, tecnici da aggiungere (max 2, solo id validi) e una nota per il titolare. Salva p.prio, p.capo, ass_capo. Riquadro nello Studio (nota, «Prima di tutto», squadre allargate, pagella). La copia H24 è ordinata per prio e il Worker sceglie prima le urgenti (rifatte dopo 10 ore invece di 20): Francesco deve ricopiare il codice del ponte.
- ⚖️ Titoli delle sentenze: «202606860» → «6860/2026», oggetto in MAIUSCOLO → frase (sigle e città restano).
- 📘 CLAUDE.md e skill .claude/skills/pubblica-versione e nuova-idea-app: regole intoccabili e passi per pubblicare, per chi lavora sul codice con Claude.
- Test: e2e/idee_v201.py (18 controlli). Ancora rotti da prima: faldone.py, idee_ecc.py («Priority 5»).

## v202 (7 dic 2026) — com'era, prova dei dati letti, schizzo, Telegram
- 🕰️ Mappa → «Com'era»: foto di ogni anno. 2014→oggi da Esri World Imagery Wayback (waybackconfig.json, ultima versione di ogni anno, https e CORS aperti); 1988, 1994, 2000, 2006, 2012 dal Geoportale Nazionale (MASE, WMS ortofoto, EPSG:4326, layer OI.ORTOIMMAGINI.<anno>.33/.32). Il Geoportale risponde solo in http (https fa 301 verso http, vedi replica/sonde/aeree.txt) → passa dal ponte: /aeree, solo GetMap e solo le 5 mappe, cache 7 giorni. Senza ponte gli anni del Geoportale sono spenti. «↔️ Confronta con oggi»: tendina (clip in prerender) tra l'anno scelto e il satellite di oggi.
- 🔍 Lettura documenti con la prova: sotto ogni dato riconosciuto la riga del documento da cui viene (rigaProva, ≥50% delle parole; «somiglia» se non è identica; avviso se non c'è); per le foto «📷 Fammelo vedere nella foto» ritaglia il punto dell'originale (Tesseract con blocks:true → righe con bbox).
- ✏️ Schizzo del sopralluogo: «Nuovo schizzo» crea un foglio quadrettato 1600×1200 tra le foto del sopralluogo e apre lo strumento «Segna» con due attrezzi nuovi: ✎ mano libera e ／ linea (raddrizzata se quasi orizzontale/verticale), più il nero. Si salva come le foto (Faldone, verbale).
- ✈️ Telegram nel Worker: l'app manda il token di @BotFather (/studio/telegram con la password dell'ufficio) → setWebhook su /tg/<segreto> con secret_token, codice di 6 cifre; «/start CODICE» collega SOLO quella chat privata. Messaggi e vocali (Whisper di Cloudflare) → risponde un tecnico con le pratiche anonime (ultimi 6 scambi come memoria); «DA FARE: …» diventa promemoria nell'app (ass_tg_fare, riquadro «Da Telegram» nello Studio). Le soluzioni notturne arrivano anche su Telegram con 👍/👎 (tg_dec → p.sera.tg e un fatto nella pratica). Ritiro con /studio/risultati (telegram, tgDec, tg) e /studio/presi.
- Francesco deve ricopiare il codice del ponte (anche per la v201).
- Test: e2e/idee_v202.py, worker/telegram_aeree.mjs; ripassati idee_v201, idee_github, ocr_vero, mappa, ia_cloudflare.mjs.

## v203 (7 dic 2026) — terza rosa: tutte e 7
- ☀️ Buongiorno su Telegram: il Cron del Worker, tra le 8 e le 11 ora italiana (Intl Europe/Rome), una volta al giorno (KV tg_bg), manda scadenze di oggi e dei prossimi 3 giorni, urgenze del capo, pratiche ferme da 10+ giorni, novità delle sentinelle dell'ultimo giorno (legge data/sentinelle.json dall'app). Niente IA. Comando /oggi per averlo subito. L'app manda in sync un'«agenda» anonima (titoloAnon, prio, fase, compiti mascherati).
- 📂 Faldone che si legge da solo: leggiFaldoneUno() ogni 2 minuti (un documento alla volta, ass_fald_auto): PDF (testo o OCR della prima pagina) e immagini non da sopralluogo; categoria dal testo (CAT_TESTO) se era Altro/Foto/Da software; righe con scadenza/entro/valido fino + data futura → compiti {da, prova, auto}. Testo salvato in d.testo (20k).
- 📋 Checklist dei documenti: tipo di pratica anche dal titolo (chiavi di GUIDE, sanatoria→salvacasa) e spunta anche col testo letto dei documenti.
- 📨 Solleciti pronti: al giro del capo, pratiche in attesa del cliente da 5+ giorni → messaggio con segnaposto (p.sollecito), mostrato nel riquadro del capo con WhatsApp (wa.me, prefisso 39), email e copia; inviato → fatto nella pratica.
- 🛰️ Sentinella per pratica: abbinaSentinelle() mette nei fatti delle pratiche le righe degli albi del loro Comune (max 5 per giro), e se la riga nomina la via completa o foglio+particella crea un compito «Controllare l'atto…» e alza la priorità.
- 💶 Parcella suggerita (Faldone): forbice min/consigliato/max con voci, spese vive, perché e fonti (ricerca web, DM 17/06/2016 come riferimento), pesando i compensi delle pratiche simili (campo p.compenso). Solo dati anonimi all'IA.
- 🧰 Skill per Claude: .claude/skills/aggiungi-sentinella e sistema-sentinelle.
- Worker cambiato: Francesco deve ricopiarlo.
- Test: e2e/idee_v203.py, worker/telegram_aeree.mjs (Buongiorno).

## v204 (7 dic 2026) — token di Telegram più tollerante
- Francesco riceveva «il token non sembra quello di @BotFather»: ora app e Worker cercano il token (numeri:~35 caratteri) dentro tutto il testo incollato (anche con la frase di BotFather intorno, spazi o a capo). Messaggio d'errore più chiaro nell'app. Worker da ricopiare.

## v205 (7 dic 2026) — Telegram: il token si perdeva
- Il vero motivo dell'errore: collegaTelegram() ridisegnava il pannello (aggiorna) PRIMA di leggere il campo, che quindi arrivava vuoto («incolla prima il token…» / al Worker «non sembra di BotFather»). Ora legge il campo prima, lo tiene in A.tgTok e il campo lo mostra di nuovo se il pannello si ridisegna.

## v206 (7 dic 2026) — chat coi tecnici: 5 regole semplici
Francesco: «all'improvviso, mentre faccio una richiesta, si intasa, si sovrascrive» e il riquadro in alto non gli piaceva. Rifatto con IA finte:
una domanda produceva 9 messaggi e 10 chiamate in 30 s, e ogni risposta di un collega svuotava il riquadro di scrittura («Poi chiedi anche per il condono del garage» → «l garage»).
Regole prese da ChatGPT/Claude/WhatsApp/Open WebUI, scelte tutte e 5 da Francesco:
1. **Il testo che scrivi o detti non si tocca mai**: `svuotaBozza(testo)` svuota solo se il testo è quello appena inviato; `ridisegnaTenendo()` in `aggiorna()` lascia al suo posto il campo con il cursore (niente tastiera che si chiude); la dettatura scrive anche in `A.bozza`.
2. **Una domanda = una risposta**: la regia resta (consulenti scaltri) ma i colleghi non entrano da soli: sotto la risposta «Chiedi anche a» (chip `data-ass-bussa`), «⏳ Più avanti servirà», riga «💡 Opportunità … 👉 Sviluppala» (`data-ass-oppsvil`, `m.oppChi`, `promptProposta`). Vecchio giro automatico facoltativo: chip «🚪 Colleghi da soli: sì/no» = chiave **`ass_entrano`** (predefinito no).
3. **Via il riquadro in alto**: niente più messaggi nascosti dietro «Avanti» (sorveglia non imposta più `V.fronte`); `barraLettura()` è una striscia sottile solo mentre suona un audio (⏸/▶, nome, ✕); il microfono ferma l'audio (`zitto()`).
4. **Scorrimento**: `A.seguo` (sei in fondo?) decide se la chat scende da sola; se stai leggendo più su compare «↓ N nuovi» (`#ass-nuovi`, `pillNuovi`). Quando scrivi tu si torna in fondo.
5. **Una riga «✍️ X sta scrivendo… ■ Ferma»** (`.ass-scrive`) al posto del riquadro di attesa; il tasto Invia non è più disattivato: il messaggio va in coda.
Test: `replica/test/e2e/chat_regole_semplici.py` (porta 8806, tutto ok). `bussa.py` e `proposte_auto.py` ora accendono `ass_entrano` (provano il giro facoltativo). `indietro_audio.py` falliva già su v205.

## v207 (8 dic 2026) — la squadra dei cervelli, coordinata dal capo, che lavora H24
Idea di Francesco: non un cervello unico ma tanti piccoli cervelli/robot specializzati coordinati da uno sopra; scelta «ognuno dove conviene»
(spunti da TeamSystem Normo.ai, PermitFlow, UpCodes, Graphiti, Markus: vedi memoria del progetto). Priorità: lavorare ad app chiusa.
- 🛡️ Anti-bufala: scripts/bufale.py (dentro fetch.py) segna n.dubbia (1° aprile da fonte non ufficiale, titolo con bufala/smentita, ≥2 toni
  sensazionali; in più «atto che non trovo in Gazzetta/Normattiva» solo come motivo aggiuntivo). Stesse regole in assistenti.js (dubbia(),
  window.notiziaDubbia). Le dubbie restano nella Rassegna col bollino 🔴 «Da verificare» (verifica() in app.js) ma non vanno a oppPer,
  smistamento, vantaggi, smistatore. fetch.py scrive anche docs/data/ultime.json (edilizia ultimi 3 giorni, leggero, per il Worker).
- 📬 Smistatore nel Worker (smistatore(), ogni ora): legge data/ultime.json, istruzioni sisSmist() mandate dall'app (le stesse di smistamento()),
  impronte ANONIME delle pratiche nel sync; i collegamenti → ntfy Studio + Telegram, e la pratica passa davanti nel giro di lavora() con la
  novità nella domanda (st.novita). L'app ritira d.smist → fatto «📬 Novità … collegata dallo smistatore» (niente messaggi in chat).
- ⚖️ Norme con la data: cervelloNorme() (telefono) e normeH24() (Worker, ogni 6 ore, legge data/norme.json): ogni cambio di una norma citata
  avvenuto DOPO l'apertura della pratica entra nei fatti con la data (p.nrmVisti, id «k@data»), notifica se recente, e segna p.ckn.vecchia.
  Il cervello dello studio ha «valida dal» (v.dal) e l'archivio «valeva dal… al…». istrDate(p) nel prompt.
- 🧭 Stratega (sisStrat, p.strat): 2-3 strade confrontate (veloce/economica/rende/sicura) con passi, tempi, costi, resa, rischi, bonus abbinati,
  norme, consiglio e «domani»; ricerca web + doppio controllo; riquadro nel Faldone, istrStrat nel prompt; notifica «🧭 Strategia pronta».
- 🏛️ Comuni (ass_comuni, sisComuni): scheda per Caserta e i comuni degli immobili (regolamento, piano, SUE, oneri, vincoli), web, ogni 30 giorni;
  tab «Comuni» nel Cervello; istrComune nel prompt.
- 📋 Checklist con norme (p.ckn, sisCkn): requisiti con norma e articolo, solo voci con norma; riquadro nel Faldone; si rifà quando una norma cambia.
- ☁️ Stratega, Comuni e Checklist girano nel Worker (cervelliH24(): un lavoro all'ora dopo lavora(), tetti al giorno 6/2/3, prima i comuni
  senza scheda, poi le checklist, poi le strategie più vecchie, urgenti ogni 2 giorni). L'app manda nel sync ctx anonimo, norme, prio, creata,
  serveCkn, stratD, comuni e le istruzioni; ritira d.cervelli / d.cervelliSt (ass_cervelli_h24). Con l'ufficio attivo il telefono non li ripete.
- 🚦 Fasi: FASE_RUOLI, respFase(p) (p.resp per forzare), compiti per fase; responsabile nella Bacheca; istrFase nel prompt.
- 🤝 Dopo la pratica: p.dopo (scadenze dopo la chiusura per tipo di lavoro) e un messaggio dopo 30 giorni col tono del profilo cliente
  (segnaposto, lo manda sempre Francesco: WhatsApp/Copia/Non serve). Riquadro nello Studio.
- 📝 Documenti: proposte (cambio di fase → p.docFase; documento consegnato con norma cambiata → m.autoAgg) con un tocco «✍️ Prepara»
  (regola v206: niente messaggi automatici in chat).
- 🧠 Cervello capo: cervelloCapo() ogni 6 ore ad app aperta, budget giornaliero per cervello (ass_squadra), diario; pannello
  «🤖 La squadra dei cervelli» in cima al Cervello con pallini e diario (anche quello del Worker).
- Worker cambiato: Francesco deve ricopiare il codice del ponte.
- Test: e2e/squadra_v207.py (porta 8807), worker/cervelli_h24.mjs; ripassati chat_regole_semplici, proposte_auto, idee_v203, idee_v201,
  ufficio_h24, smistamento, vantaggi e tutti i test del Worker; guardia_web OK.

## v208 (8 dic 2026) — Scheda Vantaggi: riprova da sola e avvisi che si chiudono
- Francesco vedeva «Lavori automatici non riusciti · Scheda Vantaggi di una pratica · nessuna connessione o IA lenta» (7 dic 08:51, caso isolato: telefono senza rete o IA lenta).
- `vantaggi(pid, manuale, tentativo)`: nel giro automatico, se l'errore è di rete/tempo (408, Failed to fetch, TEMPO, offline) non si segna subito: `riprovaVantaggi` riprova appena torna la rete (evento `online` + 20 s) o tra 3 minuti, al massimo 2 volte; solo al terzo fallimento va in `ass_problemi`.
- `risolto(...dove)`: quando la scheda riesce toglie da `ass_problemi` gli avvisi «Scheda Vantaggi di una pratica» e «Vantaggi del giorno».
- Test: `replica/test/e2e/vantaggi_riprova.py` (porta 8794), `vantaggi.py`, `guardia_web.py`.

## v209 (8 dic 2026) — Idee dal post di Felix Rieseberg «How to be more ambitious» (tutte e 6 scelte da Francesco)
- 🎯 Obiettivo del cliente (`p.obiettivo` {t, da: titolare|tecnico|stratega, fig, d}): il risultato, non il modulo. I tecnici lo scrivono con una
  riga «OBIETTIVO: …» (tolta dal testo da `estraiObiettivo`, aggiunta a TAG_RE e al filtro delle notifiche del Worker), lo stratega lo prende da
  `strat.a`, il titolare lo scrive nel Faldone (`bloccoObiettivo`). Entra in `ctxPratica` (quindi anche nei cervelli H24) e in `istrSquadra`.
- 🧠 Istruzioni dei tecnici: «IL RISULTATO, NON IL MODULO» (e dopo cosa succede?) e «COME IL MIGLIORE DEL SETTORE» (dati veri, metodo, cosa lo
  dimostra; versione più profonda, non più lunga).
- 🔍 Secondo parere in chat (`serveParere`, `PARERE_RX`, opzione `ass_parere`, predefinito sì; serve anche `ass_doppio`): risposte con norme,
  importi o scadenze e i documenti preparati le ricontrolla da sola un'IA diversa (`doppioControllo` con `evita`). La risposta si vede subito,
  il bollino arriva dopo; nessun messaggio in più (regola v206). Se l'IA non risponde resta il tasto «Riprova».
- 🧑‍⚖️ Prova del funzionario (`sisFunz`, `cervelloFunzionario`, `applicaFunz`, `p.funz` {esito passa|integrazioni|bocciata, ente, giudizio,
  rischi[{t, grav, norma, rimedio, ok}], fonti, web, h24}): istruttoria del funzionario più severo, sempre con ricerca web (aggiunta a guardia_web).
  Automatica: `funzionarioPresto(p)` quando si prepara un documento o la pratica passa a «In corso»/«Inviata» (dopo 20 s se libero, oppure
  all'ufficio H24); il capo la fa nel giro (`funzServe`, tetto 3 al giorno); ogni 7 giorni o se la pratica è cambiata (dopo 1 giorno).
  Notifica (tipo «funzionario», tag judge) solo con rischi gravi. Riquadro nel Faldone con «grave/media/lieve» e rimedio; tocco = sistemato.
  Passando a «Inviata» con rischi gravi aperti compare l'avviso. `istrFunz` nel prompt. Nella squadra dei cervelli: «Funzionario».
- ☁️ Worker: cervelliH24 con `funz` (tetto 4/giorno); passa davanti se `funzPresto`, poi checklist, poi funzionario, poi strategia.
  L'app manda nel sync `sisFunz` e nelle impronte `serveFunz`, `funzPresto`, `fzDom` (domanda anonima, documenti solo per categoria: `p.docCat`).
  Notifica ntfy Studio + Telegram con rischi gravi. Ritiro `tipo: "funz"`. PONTE_CODICE aggiornato: **Francesco deve ricopiare il codice del ponte.**
- 🏆 Traguardi misurati (`TRAG`, `misureTraguardi` con cache 10 min, `ass_traguardi`, pannello nel Cervello sotto gli obiettivi): % pratiche che
  passano il funzionario, % risposte confermate dal secondo parere (30 giorni), giorni medi apertura→invio (`p.inviataD`, nuovo), pratiche ferme
  da più di 10 giorni. Entrano nelle istruzioni (`istrTraguardi` dentro `istrObiettivi`).
- CLAUDE.md: sezione «Lavorare con ambizione» (risultato e non compito, versione più profonda, mai giudicarsi da soli, squadra di mestieri).
- Test: `replica/test/e2e/rieseberg_v209.py` (porta 8809, `SCHERMATE=cartella` per le schermate), `replica/test/worker/funzionario_h24.mjs`;
  ripassati squadra_v207, chat_regole_semplici, ufficio_h24, studio_titolare_serale, vantaggi (stesso esito di prima), tutti i test del Worker, guardia_web.

## v210 (8 dic 2026) — 12 idee da 8 repo segnalati da Francesco (tutte scelte da lui)
Fonti: kodustech/awesome-code-review-tools (1), garrytan/gstack MIT (2, 3, 7, 8), obra/superpowers MIT (4), ranxianglei/billion-context (5, solo l'idea),
h4ckf0r0day/obscura Apache-2.0 (6, 9, 10), AppFlowy (11, 12, solo l'idea). Scartati: claude-mem (da PC, abbiamo già memoria), Ilm-Alan/frontend-design (c'è già unslop).
- 1 Controllo automatico: `.github/workflows/controllo.yml` (ESLint con sole regole da errore vero, `.github/lint/`; `replica/test/controlli_base.py`: versione nei 3 posti,
  file in SHELL, PONTE_CODICE uguale, script Python che si avviano; guardie) + notifica 🛠️ «Controllo app» su 📰 Notizie se fallisce; `codeql.yml` (JS, Python, Actions).
  ESLint ha trovato una chiave doppia `_indice` in `docs/mappa.js` (tolta, valeva la seconda).
- 2 Skill `revisione-separata` (aiutante separato + CodeQL + riga «Controlli fatti» nel diario); `pubblica-versione` aggiornata (passi 3b e 6b).
- 3 Guardia `.claude/hooks/guardia.py` + `.claude/settings.json` (PreToolUse): push forzati, cancellare main, `rm -r` su docs/scripts/replica/.github/.claude, DELETE via API, scrivere a mano docs/data. Test `replica/test/guardia_comandi.py` (22).
- 4 Skill `trova-la-causa` e `prova-prima-di-dire-fatto` (adattate da superpowers).
- 5 Memoria a strati: `stratiPratica(pid)` dopo ogni risposta riassume a blocchi di 20 i messaggi oltre gli ultimi 12 (`p.strati` [{da, fino, n, t, liv}], max 8, i 4 più vecchi
  si uniscono in uno strato superiore); `rispondiGemini` manda gli strati + le frasi dopo l'ultimo strato + `cercaStoria` (passaggi esatti dei messaggi vecchi a parole chiave).
  Interruttore `ass_strati` (contatore 📊, nella copia di sicurezza). Test `e2e/memoria_strati.py` (porta 8811).
- 6 Sentinelle: pagine che rispondono ma sono in JavaScript → `scarica_js` con obscura (archivio normale, mai stealth; env ripulito; tetto 12 minuti a giro); pagine di «verifica anti-robot» = blocco.
  Il giro gira SENZA permesso di scrittura; il lavoro `salva` controlla con `scripts/sentinelle_salva.py` (JSON valido, solo JPEG veri) e pubblica. Pannello: «letta col browser».
- 7-8 `scripts/salute_app.py` + `salute.yml` (dopo «Controllo app»): apre l'app pubblicata 3 volte, errori JS, versione, Studio e schede; mediana dei tempi in cache `.salute`, avviso se +50% e +1 s.
- 9 Worker: rotta `/leggi` (associazione Browser Run «BROWSER», `quickAction("markdown")`, cache 1 giorno, solo pagine pubbliche, password dell'ufficio SEMPRE, 451 se il sito blocca i robot);
  `/` risponde `browser`. App: `leggiPagina` (riserva Jina Reader), link incollati in chat letti e mascherati, fonte ufficiale corta in `cercaWeb` letta intera; `ass_browser_ok`.
  Test `worker/leggi_pagina.mjs`, `e2e/leggi_pagina.py` (8814). Francesco deve ricopiare il ponte e aggiungere l'associazione.
- 10 Foto-prova delle sentinelle: screenshot obscura → JPEG 480 px in `docs/data/foto-sentinelle` (ultime 40) + `sha` del testo; niente foto degli albi pretori (nomi di privati).
- 11 Calendario del mese nell'Agenda (`calendarioMese`, `A.calMese`, `A.calGiorno`). 12 Modelli di pratica (`MODELLI_PRATICA`: CILA, SCIA, PdC, sanatoria, DOCFA, successione,
  APE, bonus casa, agibilità, SCIA antincendio; `applicaModello`: compiti, documenti da chiedere nelle note, obiettivo, squadra). Test `e2e/calendario_modelli.py` (8815).
- Controlli fatti: ESLint OK, controlli_base OK, guardia_comandi 22/22, guardia_web OK, 6/6 test del Worker, e2e memoria_strati, leggi_pagina, calendario_modelli,
  chat_regole_semplici, chat_veloce_sospesi, proposte_auto OK; mappa_gps e chat_mappa senza errori. Revisione separata: 4 problemi gravi corretti (browser delle sentinelle
  con permesso di scrittura → lavoro separato; `/leggi` aperto senza password → sempre password; `stratiPratica` rimetteva `A.lavoro` a una risposta in corso → solo se è ancora suo,
  stesso fix in `titolaPratica`; pagine incollate non mascherate → mascherate) + dubbi: link non letto dichiarato all'IA, cache senza fallimenti, foto più recenti per data.

## v211 (8 dic 2026) — l'ufficio H24 «a riposo» non sembra più un guasto
Francesco vedeva «ultima proposta riuscita: 7 dic, 22:01» con l'ultimo giro l'8 alle 12:30 e pensava a un guasto. Causa: nessuna. Il Worker ripensa ogni pratica
al massimo ogni 20 ore (10 se urgente); quando le ha già viste tutte il giro finisce senza lavoro e `ultimoOk` non si aggiorna.
- `controllaUfficio`: nuova riga «😴 Tutto regolare, non è un guasto… Il prossimo lavoro verso <ora>» (stessa formula del Worker: max(fatte, seraD) + 10/20 ore,
  sulle stesse pratiche che manda `h24Sync`). Non compare se c'è un errore, se il Worker non gira da 3 ore o se una pratica non è mai stata ripensata. Worker invariato: niente da ricopiare.
- Test `replica/test/e2e/ufficio_riposo.py` (porta 8816).
- Controlli fatti: controlli_base OK, ESLint OK, guardia_web OK, e2e ufficio_h24 e ufficio_riposo OK. Revisione separata: 2 problemi corretti (diceva «tutto regolare» anche
  col Worker fermo da ore; contava solo le pratiche già ripensate).

## v212 (8 dic 2026) — Bot Telegram potenziato: le 7 idee scelte da Francesco
- 📋 Menu a tasti fisso (Pratiche, Scadenze, Vantaggi, Promemoria, Tecnico, Nuovo cliente, Resoconto, Aiuto) e comandi registrati con `setMyCommands`; tocco su una pratica = fase, cose da fare, vantaggi, ultima novità e ultima idea dei tecnici.
- 🧑‍🔧🔎 Tecnico a scelta (tasto o «Ingegnere: …», KV `tg_fig`); per norme, bonus, procedure e scadenze prima ricerca web (Tavily/Jina; senza chiavi di ricerca Gemini con Google) e fonti in fondo. Scadenza unica di 25 s (limite di `waitUntil`).
- ⏰ Promemoria: `quandoDa` capisce «tra 2 ore», «domani alle 10», «venerdì alle 3 e mezza», «il 15/1 alle 9»… senza IA (fuso di Roma). KV `tg_prom`; arrivano col Cron con ✅ Fatto / ⏰ Tra 1 ora / 📅 Domani. Secondo Cron consigliato `*/5 * * * *` (giro leggero: solo promemoria e resoconto). Senza orario resta un «DA FARE» come prima.
- 📸📄 Foto e documenti: il codice del file si salva SUBITO (`tg_media` + `tg_in`), poi lettura (foto: Gemma 4 di Cloudflare, poi Gemini; PDF: `AI.toMarkdown` poi IA, o Gemini fino a 4 MB) e aggiornamento (`mediainfo`). L'app li scarica da `/studio/file?m=` (password dell'ufficio) e li mette nel Faldone; senza pratica vanno in `ass_tg_sosp` con la scelta della pratica nel riquadro «Da Telegram». Note rispondendo al messaggio del bot.
- ➕ Nuovo cliente: il testo non va a nessuna IA; l'app crea la pratica (`tgNv`), registra il cliente con `annota` e mette il titolo «Nome – cosa serve» (mascherato); se il nome non si riconosce il titolo resta generico.
- 🌙 Resoconto della sera alle 19 (`seraTg`, KV `tg_sera`): idee dei tecnici, squadra dei cervelli, novità collegate, domani, stanotte.
- Copia di sicurezza: `ass_tg_fare`, `ass_tg_sosp` e i file in attesa (`_tg`).
- Controlli fatti: `replica/test/worker/telegram_v212.mjs` (32 prove) e tutti gli altri test del Worker, `replica/test/e2e/telegram_v212.py` (16), `idee_v202.py`, `vantaggi_riprova.py`, `guardia_web.py`, `controlli_base.py`: tutti OK. Revisore separato: corretti file persi se l'IA è lenta (salvataggio subito), risposta oltre i 30 s (scadenza unica), due ritiri insieme (`A.tgRit` + niente doppioni per `tgm`), liste riscritte a ogni modifica, promemoria doppi (segnati prima di mandarli), titolo generico senza nome. Lasciato: Gemini con Google prima delle gratuite solo quando mancano le chiavi di ricerca (regola già scelta da Francesco: la verifica web non si perde mai).

## v213 (8/12/2026) — i cervelli lavorano come i migliori progetti di agenti
Idee prese dai progetti di agenti più usati su GitHub/GitLab (Ralph loop di vercel-labs, liste di framework multi-agente 2026,
«self-improving agents»). Francesco le ha volute tutte e 5. Il grosso è nel Worker (cervelliH24), le stesse regole sul telefono.
- 🔁 **Rifai finché è giusto**: `controllaLavoro(tipo, j, conWeb)` (uguale in Worker e app) controlla strategia (≥2 strade, passi, norme,
  consiglio, fonti), checklist (≥3 voci con norma+articolo, link), comuni (regolamento/piano, sportello, link), funzionario (esito, rimedi).
  Worker: fino a 3 tentativi col feedback del controllo; la strategia rifà UNA volta anche sui dubbi del doppio controllo. Telefono:
  `rifaiSeServe` = 1 tentativo in più. Problemi rimasti → `ctrl.esito = "dubbio"` (niente notifica «Strategia pronta»).
- 📋 **Lavagna** (KV `lavagna`, `lavagnaScrivi`): smistatore → stratega, norma cambiata (<60 gg) → checklist, funzionario che boccia → stratega,
  strada nuova → funzionario. Il capo (cervelliH24) legge la lavagna prima del giro normale; niente doppioni/ping-pong per 3 giorni.
- 🧱 **Tappe**: `C.tappa` nel KV `cervelli` (ricerca web, risposta, controllo); se il Worker si ferma, il giro dopo riparte dalla tappa (max 2 riprese, 3 ore).
- 📚 **Lezioni**: `C.lez[lavoro]` = errori trovati dal controllo; `d.lezioni` = lezioni dello studio (ass_lezioni con fiducia ≥0,5, dal sync);
  👎 su Telegram → KV `lez_no`, il tecnico notturno non ripropone. Sul telefono `ass_lez_tel` + `lezioniCervello(tipo)` nelle istruzioni.
- 🛡️ **Guardia**: `firmaRis` → stesso risultato = niente risultato doppio e niente notifica (anche per le proposte notturne, `st.firme`);
  3 errori di fila → `C.pausa[lavoro]` 12 ore.
- Pannello «La squadra dei cervelli»: nuovi riquadri «📋 Lavagna dei cervelli» e «🛡️ Controlli e lezioni» (`bloccoAgenti`).
- `/studio/risultati` → `cervelliSt` ha anche lavagna, pausa, lez, tappa, no.
- Test: `replica/test/worker/squadra_v213.mjs`, `replica/test/e2e/squadra_v213.py` (porta 8813); `cervelli_h24.mjs` aggiornato (la lavagna passa davanti).
- Francesco deve ricopiare il codice del ponte su Cloudflare.
- Controlli fatti: tutti gli 8 test del Worker (squadra_v213 21 prove), e2e squadra_v213 (14), squadra_v207, rieseberg_v209, telegram_v212,
  ufficio_h24, guardia_web, controlli_base, ESLint. Revisione separata: corretti il 👎 di Telegram che si perdeva dopo il ritiro dei risultati
  (ora KV `tg_prop`), la voce della lavagna segnata «fatta» anche se il lavoro falliva (ora torna in attesa una volta, poi 🔴 «non riuscito»),
  `ass_lezioni` e `ass_lez_tel` nella copia di sicurezza; dubbi accolti: tappa in chiave piccola a parte (`cervelli_tappa`, meno CPU),
  impronta «stesso risultato» salvata solo per i risultati puliti/notificati, la prova del funzionario urgente passa prima della lavagna,
  diario onesto se il secondo tentativo sul telefono fallisce, lezioni sempre passate da `maschera`.

## v214 (8/12/2026) — Condividi, pagina per il cliente, BIM in 3D, prezzario Campania
Scelte di Francesco dalla rosa dell'8/12 (NO allo studio dentro l'app Claude). Tutto dal telefono.
- 📤 **Condividi → Super Agente**: `share_target` nel manifest (POST `./condividi`, PDF/immagini/IFC/testo). Il service worker salva i file
  nella cache «condivisi» e riapre l'app su `?vai=condivisi`; `ritiraCondivisi` li mette nel Faldone in attesa (pid `_cond`, `ass_cond` max 40),
  `indovinaPratica` (senza IA: nome del cliente, titolo, comune) propone la pratica; riquadro «📤 Condivisi con l'app» nello Studio.
- 👥 **Pagina per il cliente**: link segreto (token 40 hex) dal Faldone (`bloccoCliente`, con WhatsApp). Sul ponte va il MINIMO
  (`datiCliente`: titolo senza nome, fasi, documenti mancanti, prossimo passo, messaggio, nome/telefono dello STUDIO) in KV `cli_<tok>`
  per 180 giorni; rotta pubblica `/cliente/<tok>` (CSP stretta, noindex) con caricamento di foto/PDF (max 10 MB, 20 file, KV `cuf_` 30 gg),
  avviso ntfy/Telegram senza nome; l'app li ritira (`daPaginaCliente`) nel Faldone. Si ripubblica da sola a ogni sync se cambia.
- 🧊 **Visore BIM**: `docs/bim.js` + `vendor/bim-0.0.81` (three.js + web-ifc, MPL-2.0/MIT, caricati solo quando servono). Apre gli .ifc
  del Faldone (fino a 150 MB, non vanno all'IA) o da Altro → «Modello 3D (BIM)»: piani uno alla volta, taglio, misura tra due punti, tocco = cos'è.
- 💶 **Prezzario Campania**: `docs/prezzario.js` (SheetJS 0.18.5 in vendor, Apache-2.0). Il portale della Regione blocca i robot dal sandbox
  (403) ed è un'app in JavaScript: Francesco scarica il file (XLS/CSV/XML) dal portale sul telefono e lo carica nel computo; resta nel telefono
  (cache «prezzario-dati», `ass_prezzario`). «🔎 Prezzario» su ogni voce + «Usa»; `proponiVoci` passa all'IA i 60 candidati e, se il codice
  esiste (`PREZZARIO.voce`), prezzo e unità sono SEMPRE quelli della Regione. Sempre aggiornato: avviso se l'anno è passato o se la sentinella
  «reg-lp» (pagina lavori pubblici e prezzario) vede un cambio dopo il caricamento. CSV decodificato a mano (UTF-8 o Windows-1252).
- Francesco deve ricopiare il codice del ponte su Cloudflare (rotte `/cliente/*`, `/studio/cliente`).
- Test: `replica/test/worker/cliente_v214.mjs`, `replica/test/e2e/novita_v214.py` (porta 8814, IFC di esempio in `e2e/dati`).
- Controlli fatti: `controlli_base.py` (con il nuovo controllo «ogni emoji di icone.js ha il suo disegno»), `guardia_web.py`, ESLint, tutti i 9
  test del Worker (cliente_v214 18 prove), e2e `novita_v214.py` (condividi, pagina cliente, BIM, prezzario: TUTTO OK) e tutti i 111 e2e:
  le 18 prove vecchie che non passano falliscono uguali sulla v213 (pannelli cambiati in versioni passate); `idee_v202` e `titolo_progetto`
  passano da sole (lente solo con 6 prove insieme). Revisore separato, corretti: il service worker cancellava a ogni aggiornamento le cache
  «condivisi» e «prezzario-dati» (ora restano; se il prezzario sparisce lo dice); documento del cliente doppio con due ritiri insieme
  (`A.cliRit`); pratica eliminata → link del cliente spento e i file arrivati dopo vanno tra i Condivisi invece di perdersi; nome del file
  del cliente tolto dalla notifica ntfy; icone 🧊 e ➕ vuote (mancava il disegno); `_cond` e `ass_cond` nella copia di sicurezza (+ errore
  della copia mostrato). Dubbi accolti: tetto ai file condivisi (40 MB, 150 MB per gli IFC), lista dei condivisi riletta prima di salvarla,
  visore 3D chiuso mentre carica. Lasciati: ritardo di sincronizzazione del KV tra sedi (stesso schema già usato per Telegram); documenti
  del cliente sul KV fino al ritiro (max 30 giorni), scelta di Francesco.

## Aggiornamento automatico del ponte (8/12/2026, senza nuova versione dell'app)
Francesco: incollare 120 mila caratteri nell'editor di Cloudflare dal telefono si blocca. Ha scelto che il ponte si aggiorni da solo.
- Workflow «Aggiorna il ponte» (`.github/workflows/ponte.yml`): a ogni modifica di `replica/ponte-cloudflare.js` su main lancia
  `scripts/pubblica_ponte.py`, che legge le impostazioni del Worker, lo ricarica con l'API di Cloudflare (`keep_bindings` con i tipi di
  collegamento che ha già: KV STUDIO, AI, BROWSER, segreti; stessa data e flag di compatibilità; i Cron non si toccano) e poi controlla
  che il ponte risponda ancora con ufficio/IA/Browser. Senza segreti salta (verde); se fallisce, notifica sul canale 📰 come «Controllo app».
- Segreti da mettere una volta: `CF_API_TOKEN` (modello «Edit Cloudflare Workers»), `CF_ACCOUNT_ID`, facoltativo `CF_WORKER` (se non si chiama «ponte»).
- Controlli fatti: `replica/test/pubblica_ponte_prova.py` (Cloudflare finto: salta senza segreti, collegamenti e compatibilità tenuti,
  codice identico, errori chiari con permesso sbagliato o codice rifiutato, si accorge se il ponte perde la memoria), aggiunto a «Controllo app».
- 8/12 sera: Francesco non trovava l'Account ID sul telefono → `CF_ACCOUNT_ID` ora è facoltativo: lo script lo chiede a Cloudflare
  (`/accounts`) se il permesso vede un solo account. Prova aggiunta in `pubblica_ponte_prova.py`.

## v215 (8/12/2026) — mappa: il pannello delle informazioni si chiude
- Francesco: toccando la mappa il pannello della particella saliva a metà schermo e non si chiudeva più, dentro e fuori dalla pratica.
- Causa: `#mp-info` non aveva nessun tasto per chiudersi, e `.mp-info{display:flex}` scavalcava `hidden` (restava una striscia anche da «chiuso»).
- Ora: barra in alto al pannello con ▾ (riduci/riapri) e ✕ (chiudi; in misura spegne anche la misura). Trascinando la mappa il pannello si riduce da solo; toccando il pannello ridotto si riapre. Tasto indietro del telefono: prima chiude il pannello, poi la mappa (`Mappa.indietro`). Altezza massima 38vh.
- Test: `replica/test/e2e/mappa_pannello.py` (nuovo), `mappa.py` aggiornato (indietro in due passi), `mappa_gps.py`, `chat_mappa.py`.
- Controlli fatti: guardia_web OK, controlli_base TUTTO OK, ESLint senza errori, mappa_pannello/mappa/mappa_gps/chat_mappa senza errori. Revisione separata: 1 problema grave (pannello «chiuso» ancora visibile come striscia, mancava `.mp-info[hidden]{display:none}`) corretto e aggiunto al test; dubbio sul primo tocco del pannello ridotto che non eseguiva i tasti: corretto (solo i tocchi fuori da tasti e link lo riaprono).

## v216 (8/12/2026) — 🤝 L'amico di fiducia di ogni cliente
Richiesta di Francesco: i tecnici non seguono solo la pratica ma LA PERSONA, per anni, in tutto (casa, bonus, tasse, soldi, impresa),
come migliori amici super competenti che la aggiornano passo passo. Scelte: qualsiasi cliente, partecipano tutti i tecnici,
il ragionamento lo legge sempre prima il titolare, niente familiari (il cliente è uno).
- Rubrica → scheda cliente: riquadro «🤝 Il suo amico di fiducia» (`schedaAmico`). Tecnico di riferimento (`c.amicoFig`, se manca quello
  delle sue pratiche), che chiede a tutta la squadra. `studiaAmico(cid)`: ripassa tutte le pratiche (obiettivi, vantaggi, scadenze, strategia),
  il profilo e le novità degli ultimi 45 giorni, con ricerca web obbligatoria e doppio controllo con un'altra IA. Esce: Come sta /
  Cosa gli conviene adesso / Da tenere d'occhio / Come ci ho ragionato + messaggio pronto (`---MESSAGGIO---`) da amico.
  Messaggio modificabile (salvato a ogni tasto), tasti WhatsApp, Email, Copia, «Gliel'ho mandato» (`c.amico.inviato`, aggiorna `c.sentito`).
  Le volte precedenti restano in `c.amico.storia` (max 8) e l'amico dice cosa è cambiato.
- Privacy: `anonCliente` toglie nome e cognome (parole intere; imprese/enti solo nome intero), telefono, email, CF, P.IVA, indirizzo, PEC;
  in memoria il testo resta anonimo con «[cliente]» e il nome si rimette solo sullo schermo (`amicoTesto`). Opzione nuova di `rispondi`:
  `senzaAnagrafica` (non aggiunge l'anagrafica della pratica aperta in quel momento).
- Giro automatico `amiciGiorno` (2,5 minuti dopo l'apertura, max 3 clienti al giorno, `ass_amico_g`; spegnibile con `ass_amici`="no"):
  ripassa i clienti ogni 14 giorni (7 se hanno pratiche in corso), prima i mai studiati. Notifica 🤝 «Amico di fiducia · un tuo cliente»
  senza nomi (tipo `amico` anche in `scripts/notifica.py`), il tocco apre la scheda (`?vai=cliente:<id>` in app.js).
- Buongiorno: blocco «🤝 Gli amici di fiducia hanno novità»; in Rubrica il cliente mostra «🤝 novità».
- I tecnici delle pratiche leggono nella memoria del fascicolo cosa ha notato l'amico di fiducia (`istrStudio`).
- Test: `replica/test/e2e/amico_fiducia.py` (porta 8817).
Controlli fatti: amico_fiducia.py e buongiorno_firma_schede.py TUTTO OK, guardia_web OK, controlli_base OK, ESLint 0 errori.
Revisione separata: corretta la notifica che diceva «verificato sul web» anche senza fonti; accolti i dubbi (anagrafica della pratica aperta
non più mandata, nomi tolti a parole intere, bozza del messaggio salvata a ogni tasto, tolto `amicoNo` mai scritto).

## v217 (8/12) — la mappa diventa un motore dello studio (prima ondata delle idee 1–25)
- `docs/geo.js` nuovo «motore delle mappe»: interroga Regione Campania (vincolo idrogeologico, Natura 2000, parchi, strumento urbanistico, uso del suolo, cavità, ASL),
  ISPRA (frane e alluvioni PAI), INGV (ag) + zona sismica dei Comuni (Protezione Civile) con «Controllo tra fonti», zona climatica (DPR 412/1993),
  quota (Open-Meteo), OpenStreetMap/Overpass (fiume 150 m e 10 m, cimitero 200 m, ferrovia 30 m, strade, elettrodotti, bosco). Ogni riga ha esito e fonte.
  Diretto se il portale lo permette (`docs/data/portali.json`, bot `scripts/portali_mappe.py` ogni lunedì), altrimenti dal ponte `/geo` (solo 9 portali, niente porte, niente reindirizzamenti).
- Mappa: al tocco riga veloce (UTM, quota, zona sismica e climatica) e tasto «🧭 Scheda completa» con «Metti la scheda nella pratica»; frane/alluvioni del pannello ora passano da `Geo.chiama`.
- Pratica, tab Dati: «📍 Il luogo» si compila da solo (`aggiornaLuogo`, `p.luogo` con `chiave` del punto: se cambia particella o punto la scheda scade e si rifà),
  «🔄 Aggiorna», «📄 Quadro dei vincoli nel Faldone» (docx). I tecnici ricevono i dati della mappa come [Mx] senza coordinate (`luogoIA`), segnaposto `LUOGO.*` per i moduli;
  in chat le domande su vincoli/fasce/sismica aspettano al massimo 15 s la scheda fresca.
- Test: `replica/test/e2e/mappa_luogo.py` (porta 8792), `replica/test/worker/geo_ponte.mjs`.
Controlli fatti: mappa_luogo, mappa_pannello, mappa_gps, mappa, chat_mappa senza errori; tutti i test del Worker OK; guardia_web OK; controlli_base TUTTO OK; ESLint 0 errori.
Revisione separata: corretta la scheda che poteva restare del punto vecchio (chiave del punto, nuova ricerca se il punto cambia durante la prima); accolti i dubbi sul ponte
(niente reindirizzamenti né porte), messaggio se il Word non si crea, parole chiave della chat più strette. Lasciati: ponte senza password (come le altre rotte), spazio ~5-10 KB per pratica.

## v218 (8/12) — mappa, seconda ondata (idee 7, 12, 15, 16, 17)
- 👥 «Confinanti e capacità del lotto» al tocco su una particella: confinanti dalla mappa catastale (confine contato nei due sensi, strade e acque in riga a parte),
  evidenziati in verde; indice del piano (m³/m²) → volume, superficie lorda, area oltre 5 m dai confini, promemoria 10 m tra pareti finestrate (DM 1444/1968).
- ☀️ «Sole e fotovoltaico»: PVGIS 5.3 (dal ponte /geo), kWh/anno per 1 kW, inclinazione e orientamento migliori, barre dei 12 mesi (`Geo.sole`).
- ⛰️ «Profilo del terreno» nella misura (da 2 punti): 30 quote Copernicus, dislivello, pendenza media e tratto più ripido solo su 90 m (`Geo.profilo`).
- 🚗 chip «Giro sopralluoghi» nella mappa dello Studio: pratiche in ordine dalla più vicina, tappe scelte → Google Maps con fino a 10 tappe.
- Test: `replica/test/e2e/mappa_ondata2.py` (porta 8792).
Controlli fatti: mappa_ondata2, mappa_luogo, mappa_pannello, mappa_gps, mappa, chat_mappa senza errori; guardia_web OK; controlli_base TUTTO OK; ESLint 0 errori.
Revisione separata (provata sul catasto vero di I676, 57.374 particelle): corretti i confinanti persi (14% prima, conto nei due sensi, 3 ms a lotto) e la pendenza
massima su linee corte (celle da 90 m). Accolti: strade/acque a parte, indice vecchio non più calcolato da solo, tasto profilo da 2 punti, «⏳» nel giro, verde tolto con ✕.
Da provare sul telefono: Google Maps nel browser mostra meno tappe dell'app Maps.

## v219 (8/12/2026) — 🤝 L'amico di fiducia lavora anche ad app chiusa (ufficio H24)
Francesco ha detto «Procedi» al passo proposto dopo la v216.
- App: `preparaAmico(c)` (domanda ANONIMA, uguale per telefono e ufficio) e `applicaAmico(cid, testo, o)` (salva in `c.amico`, la volta prima va nello storico,
  non sovrascrive uno studio più recente; `c.amico.h24` se viene dall'ufficio). `h24Sync` manda `amici` (max 20 clienti con pratiche o profilo:
  id, tecnico, domanda/sistema/queryWeb anonimi, data dell'ultimo studio). `h24Ritira` applica `d.amici` e salva lo stato in `ass_amici_h24`.
  Con l'ufficio attivo `amiciGiorno` sul telefono non lavora (niente doppioni). La scheda dice «☁️ Lavora anche ad app chiusa» e l'ultimo problema.
- Worker: `amiciH24` (un cliente all'ora, max 3 al giorno, ogni 14 giorni o 7 con pratiche in corso; prima chi ha pratiche in corso),
  ricerca web obbligatoria (Tavily/Jina, altrimenti Gemini con Google; senza nessuna delle due non studia e lo scrive in `amiciSt.errore`),
  doppio controllo con un'altra IA (`d.sisCtrl`), risultati in KV `amici_ris` (ritirati e cancellati con `presi`), stato `amici_st`.
  Notifica 🤝 «Amico di fiducia · un tuo cliente» (ntfy Studio + Telegram) senza nomi, che apre `?vai=cliente:<id>`.
  Gira nel Cron dei 5 minuti (giro leggero, più richieste libere) e in coda a quello dell'ora; `lavora` ora ha il suo `.catch` così non blocca i giri dopo.
- `guardia_web.py` controlla anche `studiaAmico`. Test: `replica/test/worker/amico_h24.mjs` (nuovo), `amico_fiducia.py` esteso (sync anonima, ritiro, niente doppioni).
- Il workflow «Aggiorna il ponte» ricopia il Worker su Cloudflare da solo; PONTE_CODICE aggiornato.
Controlli fatti: amico_fiducia.py TUTTO OK, tutti i test del Worker OK, chat_veloce_sospesi/novita_v214/idee_v203/buongiorno_firma_schede OK, guardia_web OK, controlli_base OK, ESLint 0.
Revisione separata: corretto il cliente «prenotato» prima del lavoro (ora riprova il giorno dopo se il giro si interrompe), `.catch` su `lavora`,
`try` per ogni cliente nella sync. Dubbi lasciati: limite di richieste di Cloudflare (mitigato col giro dei 5 minuti), ritardo del KV su `presi` (stesso schema già usato).

## v220 (9/12) — mappa, terza ondata (idee 5, 6, 10, 11, 23)
- 🕰️ «Prova dell'epoca nel Faldone» (barra di «Com'era», con la pratica aperta): tavola con fino a 9 foto della stessa particella (voli 1988-2012 del Geoportale dal ponte,
  foto Esri Wayback di più anni), sagoma in arancione, data e fonte sotto ogni foto (`tavolaEpoca`). Poi «🔎 Chiedi ai tecnici da che anno si vede l'opera»:
  una sola domanda in chat con una copia della tavola SENZA Comune, foglio e particella (`blobIA`, opzione `daApp` = non è una richiesta del cliente).
- 📝 «Appunto qui» sul punto toccato: resta nella pratica (`p.appunti`, fatto) e compare come spillo sulla mappa.
- 👣 chip «Rilievo camminando»: il GPS segna il perimetro mentre cammini (punto ogni 2 m, scarta segnali oltre ±25 m), superficie e perimetro, «Salva nella pratica» (`imm.rilievoGps`).
- 🔍 «Visura e mappa» nel tab Dati (`controlloCatasto`): la particella esiste sulla mappa? il punto salvato cade nella particella della pratica? superficie dei dati vs grafica e vs rilievo GPS.
- Caserta: riga «Piano del Comune» (PRG vigente, PUC in preparazione, link alle NTA) nella scheda del luogo (`PIANI` in geo.js, da allungare Comune per Comune).
- Icona 🕰 aggiunta a `docs/icone.js` (mancava anche per «Com'era»).
- Test: `replica/test/e2e/mappa_ondata3.py` (porta 8792).
Controlli fatti: mappa_ondata3, mappa_ondata2, mappa_luogo, mappa_pannello, mappa_gps, mappa, chat_mappa senza errori; guardia_web OK; controlli_base TUTTO OK; ESLint 0 errori.
Revisione separata: corretti il pannello del rilievo che cancellava l'appunto in scrittura, la domanda dell'app salvata come «richiesta del cliente», l'icona 🕰 mancante;
accolti i dubbi (tavola per l'IA senza dati catastali, zoom delle foto in base al lato, punto senza particella, chiave del controllo visura). Lasciato: indietro durante il rilievo lo chiude.

## v221 (9/12) — mappa, quarta ondata (idee 3, 4, 13, 14, 18, 25 + grafica)
- Chip della mappa raccolte: in vista Dove sono, Satellite, Com'era, Misura e «🗂️ Strati e attrezzi», che apre gli altri strati e gli attrezzi (`.mp-altri`, ricordato in `mappa_altri`).
- 📐 «Tavola di inquadramento nel Faldone» sulla particella: territorio 1,5 km, ortofoto di dettaglio con la sagoma, estratto catastale e dati del luogo (`tavolaInquadramento`).
- 📥 «Zona senza internet»: salva il satellite della zona visibile (max 600 immagini a volta, tetto 2400 in tutto, si tolgono le più vecchie) nella cache `mappa-offline`;
  il service worker la usa per prima per il satellite Esri.
- 🚧 Arrivo in cantiere: aprendo la mappa dallo Studio entro 150 m da una pratica, propone «⏱️ Apri e conta il tempo» o «📁 Apri la pratica» (`arrivoCantiere`, callback `cantiere`).
- 📸 Foto mandate su Telegram come file: la posizione della foto (`doc.gps`) le mette sulla mappa della pratica.
- 🏢 Ricontrollo dei luoghi (`giroLuoghi`): una volta al giorno, ad app aperta, rifà la scheda del luogo di 3 pratiche aperte vecchie di 30 giorni; se cambia un vincolo,
  un rischio o una fascia lo scrive nella pratica e manda l'avviso 🏢 (tipo «avviso», `titoloAnon`).
- Test: `replica/test/e2e/mappa_ondata4.py` (porta 8792).
Controlli fatti: mappa_ondata4, mappa_ondata3, mappa_ondata2, mappa_luogo, mappa_pannello, mappa_gps, mappa, chat_mappa senza errori; guardia_web OK; controlli_base TUTTO OK; ESLint 0 errori.
Revisione separata: corretto lo spazio senza limite della mappa salvata (tetto 2400); accolti: copia salvata usata per prima, zoom oltre 20, cantiere a mappa chiusa,
tentativo segnato nel giro dei luoghi. Lasciati: `ass_giro_luoghi` e `mappa_altri` fuori dalla copia di sicurezza (sono solo stati tecnici).

## v222 (9/12/2026) — niente zoom col pizzico fuori da mappa e 3D, testo più grande dal tema
- Francesco: pizzicando per errore la grafica si rovinava (pagina rimpicciolita a metà schermo, mappa spostata).
- `index.html`: viewport con `minimum-scale=1, maximum-scale=1, user-scalable=no`. `style.css` (blocco v222): `html{touch-action:pan-x pan-y}`,
  `body{overflow-x:clip}` (NON su html: romperebbe il blocco dello scorrimento sotto i pannelli), `html .ol-viewport,.bim-c{touch-action:none}`
  (il pizzico lo gestiscono OpenLayers e three.js). `theme.js`: `gesturestart/gesturechange` bloccati fuori da mappa e 3D (iPhone).
- Foto e documenti nell'app non si ingrandiscono più col pizzico (se servirà: un visore a tutto schermo con zoom proprio).
- 🔤 Dimensione del testo nel foglio «Colori e tema»: Normale / Grande / Molto grande = campo `ts` (1, 1.12, 1.25) della chiave `tema`,
  variabile CSS `--ts`; tutte le `font-size:Npx` di style.css sono diventate `calc(Npx*var(--ts,1))`. Dopo il cambio si ricalcola `misure()`.
  `tema` ora è anche nella copia di sicurezza (ripristinata solo se manca).
- Test: `replica/test/e2e/zoom_bloccato.py` (porta 8799): pizzico del browser e due dita fuori mappa → scala 1 (prima: 2 e 1,43); mappa zoom 6→7,8; 3D pixel del modello ×4,8; testo 16→20 px e resta dopo la riapertura.
Controlli fatti: zoom_bloccato, barra_studio, mappa_pannello senza errori; guardia_web OK; controlli_base TUTTO OK; ESLint 0 errori.
Revisione separata: corretto `html,body{overflow-x:clip}` → solo body (sotto fogli/almanacco/schede la pagina tornava a scorrere); tolto il listener `touchmove` non passivo (inutile su Android, rallentava lo scorrimento);
aggiunti `misure()` dopo il cambio testo e `tema` nella copia di sicurezza. CodeQL: API 403, si guarda il run «Sicurezza (CodeQL)».

## v223 (9/12/2026) — 👁 visore a tutto schermo per foto e PDF con zoom a due dita
- Francesco: dopo il blocco del pizzico (v222) i documenti devono ingrandirsi come la mappa.
- Nuovo `docs/visore.js` (in `index.html` e `SHELL`): `Visore.apri(blob|url, nome)`, `Visore.chiudi()`, `Visore.aperto`, `Visore.stato()`.
  Zoom con due dita (fino a ×8), doppio tocco (×2,5 ↔ intero), tasti − ＋, trascinamento con scorrimento che continua, ⬇️ scarica, ✕ e tasto Indietro (`unPassoIndietro`).
  PDF con pdf.js (`vendor/pdf`): riquadri della misura giusta, pagine preparate solo vicino allo schermo (IntersectionObserver, una alla volta) e liberate quando ci si allontana;
  ingrandendo, la pagina guardata si ridisegna nitida (fino a 4096 px, max 3 nitide). Max 200 pagine.
- Si apre da «👁 Apri» nel Faldone (`data-vis-doc`, foto e PDF) e toccando le foto dell'app (`img[data-zoom]`, sopralluogo `.ass-foto`, notizie `.pop-fig`, sentinelle `.sen-foto`, mappa `img.mp-foto`).
  `theme.js`: `.vis-c` tra le zone dove il pizzico è libero (iPhone).
- Test: `replica/test/e2e/visore_zoom.py` (porta 8799).
Controlli fatti: visore_zoom TUTTO OK (2 volte), zoom_bloccato OK, guardia_web OK, controlli_base TUTTO OK, ESLint 0 errori; faldone.py rotto già prima (stesso errore senza le modifiche).
Revisione separata: corretto il visore che alla chiusura cancellava l'indirizzo delle foto dell'app (miniature rotte); accolti PDF lunghi a pagine pigre, avviso se il file non c'è sul telefono, `.vis-c` libero su iPhone.

## v224 (9/12/2026) — motore delle IA più veloce e più potente
- Francesco: gli assistenti «vanno in sofferenza»; ha scelto tutte e 7 le idee proposte.
- ⚡ Gara più rapida (`rispondiRiserve`): la seconda IA entra dopo 4 s (8 s lavori leggeri) invece di 10/20, una terza dopo altri 4 s (`MAXG = 3`).
- ⚡ Corsia veloce: per le domande brevi di Francesco (< 600 caratteri, niente documenti) parte SUBITO anche un'IA di un altro fornitore (Groq davanti), insieme a OpenRouter. Interruttore `ass_veloce` (predefinito sì).
- 💬 OpenRouter tenuta per Francesco: se non aspetta lui (`opz.chatD`, `opz.perTe` o `A.attesa`) OpenRouter va in fondo come per i lavori leggeri. Interruttore `ass_or_per_te`. Nel Worker (`chiedi`) i giri senza `presto` mettono OpenRouter per ultima e Cloudflare dopo Groq (i neuroni servono anche a Whisper e alle foto).
- 💪 NVIDIA: modelli letti online (`online`), davanti DeepSeek V4 Pro, Kimi K3, DeepSeek V4 Flash; nel Worker idem con `modelli()` (ora con memoria di 6 ore, `MODC`).
- ☁️ Cloudflare: `@cf/openai/gpt-oss-120b` in `CF_MOD` (app e Worker); per il testo va per primo (`CF_TESTO`), per le foto resta prima Gemma 4. `testoCF` legge anche il formato `output`.
- 🌱 Pollinations (EXTRA, `ass_pokey`, https://gen.pollinations.ai/v1, chiave gratuita «pk_» senza carta): modelli gratuiti letti online (esclusi quelli a pagamento); un 402 salta solo quel modello fino a domani. Anche nel Worker.
- 🌐 Ricerca web: Exa (`ass_xkey`, type instant + testo) e Firecrawl (`ass_fkey`, v2/search) cercano IN PARALLELO con Tavily, risultati uniti senza doppioni (max 9), Jina resta riserva; `A.webDa` dice da dove vengono. Nel Worker in fila: Tavily → Exa → Firecrawl → Jina.
- Pollinations, Exa e Firecrawl passano dal ponte se c'è (`PONTE_IA` e `IA` del Worker). Chiavi nuove mandate all'ufficio H24 (`chiavi.pokey/xkey/fkey`).
- `window.assRispondi` per le prove. Test: `replica/test/e2e/motore_ia.py` (porta 8824), `replica/test/worker/ia_cloudflare.mjs` e `amico_h24.mjs` aggiornati (ora scrive Groq e controlla Cloudflare).
Controlli fatti: motore_ia TUTTO OK (12 controlli), riserve e web_gratis senza errori JS, 11 prove del Worker TUTTO OK, guardia_web OK, controlli_base TUTTO OK, ESLint 0 errori. idee_repo_ia, altre_ia, ia_gratis_omniroute, pannello_chiavi_semplice falliscono uguali anche senza le modifiche (cercano SambaNova/LLM7/OVH tolte nella v197).
Revisione separata: corretti Cloudflare primo nei giri H24 (consumava i neuroni di Whisper), icone Exa/Firecrawl mancanti nel pannello consumi, 402 di Pollinations che bloccava tutto il fornitore, elenco modelli del Worker letto a ogni giro, Exa/Firecrawl non sbloccati dalla prova del ponte. Lasciati: la corsia veloce consuma una richiesta OpenRouter anche quando vince Groq (OpenRouter resta comunque la prima per Francesco, come vuole lui).

## v225 (9/12/2026) — Ogni domanda al tecnico del settore giusto
- Segnalazione di Francesco: «devo investire 10.000 euro» → rispondeva l'Ingegnere. Cause trovate (test rosso su v224):
  1) nello studio non c'era nessun consulente per risparmi e investimenti («Finanza agevolata» è solo bandi e incentivi per le imprese);
  2) `smista()` sceglie con le parole chiave e, se nessuna parola corrispondeva, metteva SEMPRE l'ingegnere;
  3) dentro una pratica già aperta rispondeva sempre il tecnico della pratica, anche su un argomento di un altro settore.
- 📈 Nuova figura `patrimonio` = Consulente finanziario (indipendente, risparmi, titoli di Stato, ETF/fondi/PAC, fondi pensione, immobili a reddito, tasse sulle rendite, truffe): voci in PERSONE, documenti, software/portali, domande, obiettivi, voce, PAROLE. Telegram la riceve dall'app (Worker invariato).
- `smista()` restituisce anche `certo` (almeno una parola del mestiere) e `punti`. Se non è certo, in Accoglienza decide la segreteria con l'IA (`sceltaTecnicoIA`, una parola, max 7 s, testo mascherato, senza anagrafica, dopo che la richiesta è già salvata).
- `tecnicoPerDomanda()` in `invia()`: in una pratica aperta, se la domanda è chiaramente di un altro settore (il tecnico della pratica 0 parole), risponde il tecnico giusto, entra nella squadra e in chat compare «Domanda di un altro settore: risponde …». Non vale per colloquio, interventi, messaggi con tecnico scelto.
- `accogli()` ora è async e passa `pid` a `invia` (la richiesta non può finire in un'altra pratica durante l'attesa).
- Test: `replica/test/e2e/tecnico_giusto.py` (porta 8792): rosso su v224, verde su v225.
Controlli fatti: tecnico_giusto 8/8 OK, smistamento, cliente_domande, squadra_v207, amico_fiducia, chat_regole_semplici TUTTO OK, guardia_web OK, controlli_base TUTTO OK, ESLint 0 errori.
Revisione separata: corretti nome del cliente nuovo che poteva arrivare in chiaro alla segreteria (ora annota prima), `A.lavoro` toccato fuori dal lavoro (tolto), richiesta che poteva finire nella pratica sbagliata (pid passato), testo non salvato durante l'attesa (salvato prima). Dubbio «cambio di tecnico troppo facile»: parole generiche come «investi» ristrette a frasi sui soldi («da investire», «dove investo»…).

## v226 (9/12/2026) — Studio per settore: ogni tecnico studia tutto il suo campo sulle sue fonti
- Scelte di Francesco (9/12): fonti proprie per ogni tecnico, studio ogni giorno di TUTTE le novità (non una sola), niente esame, segreteria che sceglie il tecnico anche su Telegram, mestieri nuovi, consulenti economici con consigli specifici e prodotti veri.
- 👥 Nuovi tecnici: `mutui` 🏦 Consulente mutui e credito, `immobiliare` 🏘 Agente immobiliare, `azienda` 📊 Consulente aziendale (voci in PERSONE, documenti, software, domande, obiettivi, voce, PAROLE). Il Consulente finanziario ora nomina prodotti veri (nome, ISIN, emittente, rendimento, costi) verificati sul web. «mutuo» tolto dalle parole di notaio e valutatore (ora «atto di mutuo»).
- 📚 `FONTI`: portali di fiducia per ognuno dei 30 tecnici (nome + sito). `preparaStudio(f)` (istruzioni con le fonti, «GIÀ LO SAI» max 12 righe, due ricerche), `applicaStudio` (righe `SAPERE | … | Wn` con fonte obbligatoria, `STRUMENTO | … | … | Wn` → `ass_imparare` con `da: "studio"`), `studioSettore` (telefono, `leggero` se automatico), `studioSettoriGiro` (senza ufficio H24: 3 tecnici a ogni apertura, ogni 20 ore). Tetto per tecnico `tagliaStudio` (40 righe di studio + 15 dalla rassegna), `tagliaImparare` (max 40 voci di studio da fare). `studioDi` ora 25 righe.
- Chiavi nuove: `ass_studio_set` {fid: quando}, `ass_studio_set_h24` (stato dell'ufficio). Stanza del tecnico: «📚 Il suo studio di ogni giorno» con fonti (link), cose studiate, stato H24 e tasto «Fallo studiare adesso» (`data-ass-studiaset`).
- ☁️ Worker: `studioH24` (2 tecnici a giro, ogni tecnico ogni 20 ore, due ricerche web unite, senza fonti non salva niente, KV `studio_ris`/`studio_st`, `/studio/risultati` → `studioSet`/`studioSetSt`, cancellati con «presi»). Gira nel Cron dei 5 minuti dalla mezz'ora (giro suo, per le 50 richieste di Cloudflare; KV `cron5`), altrimenti in fondo al giro dell'ora. La sync manda `figure[].studio` e `figure[].parole`.
- ✈️ Telegram senza tecnico scelto: sceglie dalle parole del settore; se nessuna, risponde «la segreteria» come il professionista giusto.
- 🤝 Amico di fiducia: tolto il divieto sugli investimenti, ora preciso come i consulenti economici.
- Test: `replica/test/e2e/studio_settore.py` (porta 8792), `replica/test/worker/studio_h24.mjs`.
Controlli fatti: studio_settore 9/9, studio_h24 9/9, tutte le 12 prove del Worker OK, tecnico_giusto, smistamento, cliente_domande, squadra_v207, amico_fiducia, chat_regole_semplici OK, guardia_web OK, controlli_base TUTTO OK, ESLint 0 errori.
Revisione separata: corretti memoria dello studio che si svuotava in un giorno (tetto per tecnico), rischio di superare le 50 richieste per giro del Worker (giro suo nel Cron dei 5 minuti), errori dello studio H24 invisibili (stato nella stanza + problema se fermo), lista «Da imparare» tagliata a 60 dalla chat (tetto unico). Dubbi accolti: OpenRouter in fondo per lo studio automatico, «GIÀ LO SAI» più corto. Copia di sicurezza: le chiavi nuove sono solo date, non servono.

## v227 (9/12/2026) — Verifiche e controlli (dalle idee OSINT4ALL) + date vere e ombre sulla mappa
- Francesco ha letto osint4all.com e start.me/p/L1rEYQ/osint4all; analisi con il metodo replica-recon (solo ricognizione). start.me non leggibile dal container (403). Esclusi per privacy: ricerca persone, telefoni, email/fughe di dati, social. Scelte di Francesco: idee 1, 2, 3, 4, 6, 7.
- 🔎 Altro → «Verifiche e controlli» (`docs/verifiche.js`, pannello `#ver-ov`, `window.VERIFICHE`), 5 schede:
  1) ✍️ Prima di firmare: due elenchi di controllo (immobile, azienda) con link ufficiali e «Controllo completo» (pratica col tecnico, domanda già scritta e NON inviata, `window.chiediVerifica` in assistenti.js);
  2) 🏢 Impresa: cifra di controllo della partita IVA, VIES (passa dal ponte: nessun CORS), LEI da GLEIF (diretto), gare vinte in Campania dai dati ANAC; VIES fermo (`userError` ≠ INVALID) = riga grigia «non raggiungibile», mai «non attiva»;
  3) 🎓 Professionista: albi nazionali (CNI, CNAPPC, geometri, periti, geologi, agronomi, avvocati, commercialisti, notai, consulenti del lavoro) + incarichi pubblici per nome; avviso «solo dati professionali»;
  4) 🏗️ Appalti: `docs/data/appalti.json` dal nuovo bot `scripts/appalti.py` (API Pubblicità Legale ANAC, ogni mattina alle 5:17 UTC, workflow `appalti.yml`, Campania, solo lavori e servizi tecnici, 90 giorni, codici fiscali solo di società);
  5) 💶 Fondi pubblici: avvisi ANAC per Comune + link OpenCUP, OpenCoesione, Italia Domani (OpenCoesione non leggibile in automatico: risponde solo dall'Italia).
- 🗺️ Mappa: «📅 Date vere qui» nel Com'era (Esri Wayback, stesso metodo di wayback-core: solo le foto davvero diverse, con giorno dello scatto e risoluzione; si azzerano cambiando punto o chiudendo la mappa), link Copernicus Sentinel-2; nel punto «🌗 Ombre e sole» (posizione del sole NOAA, alba/tramonto/ore di sole, ombra disegnata dall'altezza scelta, giorni tipici dell'anno).
- Ponte: `/geo` accetta anche SOLO l'indirizzo REST del VIES (GET, senza memoria, `no-store`). `geo.js` SENZA_CORS + VIES.
- Chiavi nuove: `ver_tab`, `ver_firma`, `ver_fondi` (nella copia di sicurezza).
- Test: `replica/test/e2e/verifiche_osint.py` (porta 8827, 33 controlli).
Controlli fatti: verifiche_osint 33/33, tutte le 12 prove del Worker OK, idee_v202 OK, guardia_web OK, controlli_base TUTTO OK, ESLint 0 errori.
Revisione separata: corretti VIES fermo letto come «partita IVA non attiva» (ora riga grigia) e risposta VIES tenuta in memoria 24 ore dal ponte (ora mai), chiavi nuove mancanti nella copia di sicurezza. Dubbi accolti: date vere che restavano del punto vecchio (azzerate), doppio tocco su «Verifica» (bloccato mentre lavora), OpenCoesione tolto dal ponte (non usato), workflow appalti che non falliva senza file.

## v228 (9/12/2026) — Apertura veloce (l'app non resta più su «Caricamento…»)
- Avviso «Salute app» dopo la v227: apertura 1,5 s contro 0,4 s. Le misure del robot sono rumorose (prima apertura sempre ~1 s, v227 2,97/1,54/0,92), ma le cause vere sul telefono erano: a ogni apertura si riscaricavano news.json (4,7 MB, 1,26 MB compresso, `no-store`) e tutti i file dell'app (service worker «prima la rete» per tutto); bandi, atti, almanacco e anteprime (≈1,2 MB) scaricati UNO DOPO L'ALTRO prima di togliere «Caricamento…»; nessun limite di tempo (con segnale debole «Caricamento…» per sempre); ogni ritorno nell'app (visibilitychange) riscaricava tutto; `renderNovita` ripassava le 6000 notizie per ogni sezione e ricalcolava i conteggi dentro l'ordinamento (680 ms con CPU da telefono).
- Senza rete l'app NON mostrava le notizie: il service worker le salvava con l'indirizzo `?t=…` (ogni apertura una copia nuova da 4-5 MB, il telefono si riempiva) e poi non le ritrovava.
- `docs/app.js`: `caricaCopia` (notizie dell'ultima volta subito dalla cache «dati»), `carica`/`caricaRete` (una sola corsa alla volta, `carica("auto")` al ritorno solo se l'ultimo controllo ha più di 5 minuti, limite 30 s ai file e 90 s a news.json, bandi/atti/almanacco/anteprime dopo la prima schermata e in parallelo, novità delle sentinelle/sentenze tenute dopo ⟳). `renderNovita`: notizie divise una volta per sezione principale (`sezioni`, `listaDi`, `filtra({da})`), HTML identico a prima (verificato su 7 viste).
- `docs/sw.js`: file `.js/.css` con `?v=` presi prima dal telefono (precaricati con `?v=NUM`, `cache: "reload"`); dati dei bot dalla rete con ultima copia in cache «dati» (chiave senza `?t=`, tenuta tra le versioni); pagina dalla rete ma dopo 4 s la copia sul telefono. Attenzione: da ora una correzione a un .js arriva solo alzando `?v=` (come già prevede pubblica-versione).
- Misure in locale (gzip come Pages, rete 4G 6 Mbit/120 ms, CPU ×3): riapertura 1,3-1,7 s → 0,7-0,9 s (sul telefono vero di più, perché la rete non c'entra più); prima apertura in assoluto 4,1 → 3,4 s; senza rete 0 notizie → 6000 in 0,2 s; robot «Salute app» in locale 0,31-0,39 s; disegno delle notizie 682 → 25 ms.
- Test: `replica/test/e2e/apertura_veloce.py` (porta 8861).
Controlli fatti: apertura_veloce TUTTO OK, giro_schermate 0 problemi, novita_v214, recupero, barra_studio OK, ogni_tasto 540 tasti 0 errori JS, guardia_web OK, controlli_base TUTTO OK, ESLint 0 errori, HTML di renderNovita identico alla v227 su 7 viste.
Revisione separata: corretti `state.modelli` non preparato senza copia (nicchia auto vuota, «Aggiungi» in errore), pagina vecchia precaricata dalla cache del browser (ora `cache: "reload"`), errori non di rete scambiati per «senza rete» (ora `console.warn`), salvataggio della copia fuori da `waitUntil`. Dubbi lasciati: studio quotidiano/smistamento possono partire sulla copia se la rete è lenta (le notizie arrivate dopo entrano il giorno dopo, non si perdono); news.json oltre 90 s su segnale debolissimo si ferma (resta la copia).

## v229 (11/12/2026) — Super Agente 2.0, prima ondata: Home con riquadri, IA sul telefono, modalità riservata, esame delle IA
- Dalle proposte di ChatGPT (3 chat lette l'11/12, analisi nel doc «Proposte ChatGPT per Super Agente: analisi»): Francesco ha scelto tutte le fattibili e ha chiesto di partire da Home con riquadri, IA locale e «gateway» delle IA.
- 🏠 Nuovo `docs/home.js` (`#tab-home`, `window.HOME`, `window.aggiornaHome`): l'app si apre sulla Home (prima Notizie). Riquadri: barra «chiedi o comanda» (cerca…, mappa…, calcoli, verifica partita IVA, notizie, studio; il resto va al tecnico giusto con `window.chiediAlVolo` in una pratica fissa «💬 Domande al volo», `titMan`), giornata (saluto e conti), pratiche da seguire (per `prio`), scadenze (compiti scaduti + 7 giorni, da `window.homeStudio`), notizie delle ultime 48 ore (prima le norme), stato delle IA, scorciatoie. Tutto senza IA. Ordine automatico per ora del giorno, le scadenze passate salgono in cima; «Personalizza» accende/spegne e sposta (chiave `home_w`). Indietro dal telefono torna alla Home. Tasto Home nella barra in basso.
- 📱 IA sul telefono (`docs/locale.js`): catalogo di 8 modelli web-llm (Qwen3.5 4B consigliato, Gemma 4 E2B, Phi-4 mini, Ministral 3B, Llama 3.2 3B, SmolLM3 3B, Qwen3.5 2B, Qwen3.5 9B avanzato), Usa/Prova velocità (avvio, primo pezzo, parole al secondo)/Elimina, archivio protetto (`navigator.storage.persist`), spazio usato, lavori sul telefono fermi sotto il 20% di batteria. Chiavi `loc_scelto`, `loc_banco`.
- 🔒 Modalità riservata (`ass_riservato`): le domande scritte da Francesco nella chat di una pratica le fa SOLO l'IA del telefono; se non è pronta lo dice e non manda niente online; niente titolo automatico della pratica. I lavori automatici restano con la verifica web (regola 1).
- 📝 Esame delle IA (`esameIA`, `ass_esami`): 6 domande con risposta nota (CILA, DPR 380, conto, IVA 10%, SCIA 30 giorni, JSON) a ogni IA gratuita e al telefono; le risposte sbagliate pesano nell'ordine che impara (`voto`). `rispondiRiserve` accetta `opz.solo`.
- Test: `replica/test/e2e/home_widget.py` (porta 8871, 26 controlli, compresa «la domanda riservata non va a nessuna IA online»).
Controlli fatti: home_widget 29/29 (anche «con la modalità riservata nessuna richiesta online contiene la domanda», in Domande al volo e in una pratica del cliente), apertura_veloce, rieseberg_v209, idee_v203, calendario_modelli, verifiche_osint, novita_v214 TUTTO OK; giro_schermate 0 problemi; guardia_web OK, controlli_base TUTTO OK, guardia_comandi OK, ESLint 0 errori. Già rotti anche su main v228 (non toccati): altre_ia (#ass-skey, SambaNova tolta in v197), ia_gratis_omniroute, indietro_audio, idee_repo_ia (SambaNova).
Revisione separata: corretti la domanda riservata che usciva lo stesso da regia dei colleghi, secondo parere, bozze dell'ufficio, memoria a strati, titolo automatico e ricerca dell'indirizzo (ora tutti fermi con `ass_riservato`); pratiche con documenti bloccate in riservata (ora risponde e dice che i documenti non sono letti); testo della barra della Home perso al ridisegno (`bozzaBarra`); `state.lette` è un Set; due esami insieme (`A.esameIn`), stop al primo 429, telefono saltato se sta già rispondendo; `scegli()` aspetta il caricamento in corso; `chiediAlVolo` azzera le sezioni; `loc_banco`/`loc_grande_mod` nella copia di sicurezza. Dubbio lasciato: con l'ufficio H24 acceso la pratica resta sincronizzata in forma anonima (scritto nella casella).

## v230 (11/12/2026) — Super Agente 2.0, seconda ondata: Biblioteca, Scanner, vicende, Radar
- 📚 `docs/biblioteca.js` (Altro → Biblioteca, `window.BIBLIO`): PDF (anche scansionati, Tesseract max 60 pagine) e testi letti sul telefono, divisi in pezzi con la pagina, nel telefono (IndexedDB `sa_biblio`: doc, pezzi, file). Ricerca BM25 + significato (se il modello «emb» è acceso, `Locale.vettoriBiblio`). `rispondiGemini` aggiunge i pezzi giusti (soglia, max 4) con l'obbligo di citare «(Biblioteca: documento, p. N)». Documenti 🔒 riservati (scelti o con un codice fiscale trovato) MAI alle IA online: solo in modalità riservata. Eliminazione con doppio tocco. Non sono nella copia di sicurezza (pesanti): restano nel telefono con l'archivio protetto.
- 📷 `docs/scanner.js` (Altro, Home, Faldone «Scansiona un foglio», `window.Scanner`): angoli automatici (Otsu + zona chiara più grande), spostabili col dito, raddrizzamento con omografia, filtri Originale/Grigio/Bianco e nero (soglia locale), più pagine, PDF con pdf-lib nel Faldone (`window.salvaNelFaldone`, escluso dalle IA finché non lo includi) o scaricato. Chiave `scan_filtro`.
- 📚 Vicende: nuovo bot `scripts/vicende.py` (passo in `aggiorna.yml`, senza IA): TF-IDF + riferimenti normativi, confronto solo con la prima notizia della vicenda, stessa sezione, 45 giorni, max 12, provvedimenti diversi separati → `docs/data/vicende.json`. Nell'app: «La vicenda dall'inizio» nella scheda della notizia e «📚 N» sulla card.
- 🛰️ Radar: nuovo bot `scripts/radar.py` + workflow `radar.yml` (lunedì 6:41 UTC, GITHUB_TOKEN): ricerca GitHub per area (IA sul telefono, PDF, mappe e catasto, BIM, voce, edilizia, IA gratuite), progetti attivi nell'ultimo mese, esclusi quelli già nell'app e quelli senza licenza → `docs/data/radar.json` con «nuovo» rispetto ai giri prima. Altro → Radar (`docs/radar.js`): filtri per area, solo nuovi, solo licenza libera, «Copia per Claude».
- Home: scorciatoie Biblioteca, Scanner, Altro, IA; comando «biblioteca».
- Test: `e2e/biblioteca.py` (8872), `e2e/scanner.py` (8873), `e2e/vicende_radar.py` (8874, radar del primo giro in `e2e/dati/radar.json`), `replica/test/vicende_bot.py`.
Controlli fatti: biblioteca, scanner, vicende_radar, home_widget, apertura_veloce, rieseberg_v209, idee_v203, calendario_modelli, verifiche_osint, novita_v214 TUTTO OK; giro_schermate 0 problemi; vicende_bot, guardia_web, controlli_base, guardia_comandi OK; ESLint 0 errori.
Revisione separata: corretti PDF mai chiusi (`doc.destroy`, `pg.cleanup`), pagine dello scanner perse con Indietro (ora una fase alla volta e conferma se ci sono pagine), foto da 50 MP decodificate intere (`createImageBitmap` già ridotta), errore del raddrizzamento senza messaggio, push del radar senza tentativi (ora 3), date senza fuso nel bot vicende, documenti con dati personali non marcati (ora anche IBAN, P.IVA, «nato a», «residente in» = riservato), tetto 150 MB. Dubbio lasciato: indice della biblioteca tutto in memoria (va bene fino a qualche migliaio di pagine).

## v231 (11/12/2026) — Super Agente 2.0, terza ondata: territorio in mappa e salute dell'app
- Francesco: «si parla anche molto di mappe e di tutti i sistemi dietro l'app». Nuovo bot `scripts/territorio.py` + workflow `territorio.yml` (ogni mattina 7:23 UTC, dopo i prezzi delle 8), solo Campania, mai sovrascrive con dati vuoti:
  ⛽ `docs/data/carburanti.json` (MIMIT open data IODL 2.0: anagrafica + prezzo alle 8, separatore | o ;, solo prezzi ≤ 10 giorni, self/servito, medie per provincia), 🔌 `colonnine.json` (Overpass OSM, prese e kW), 🧭 `confini_campania.json` (550 Comuni, ISTAT via openpolis CC BY 4.0, semplificati ~50 m, codice catastale; una volta al mese).
- `docs/mappa.js`: strati «🧭 Confini dei Comuni», «⛽ Carburanti» (colore rispetto alla media della provincia, prezzo sull'etichetta da vicino), «🔌 Colonnine»; tocco → prezzi self/servito, media, i 3 più economici entro 5 km, «Portami qui»; colonnine con gestore, prese, kW, orari. Nuova icona ⛽ (Lucide «fuel») in `icone.js`.
- 🩺 Home: riquadro «Salute dell'app» (archivio protetto sì/no, spazio usato e disponibile, giorni dall'ultima copia di sicurezza con «Fai la copia ora», versione e ultimo aggiornamento).
- Test: `e2e/mappa_territorio.py` (8875, confini di prova in `e2e/dati/confini_prova.json`), `replica/test/territorio_bot.py`.
Controlli fatti: mappa_territorio, home_widget, biblioteca, scanner, vicende_radar, apertura_veloce TUTTO OK; mappa, mappa_pannello, chat_mappa senza errori; territorio_bot (anche virgolette non chiuse, BOM, GNL), vicende_bot, guardia_web, controlli_base OK; ESLint 0 errori.
Revisione separata: corretti CSV con virgolette che si mangiavano le righe (`QUOTE_NONE`), meno di 800 distributori = file non scritto, accenti (utf-8 poi latin-1), BOM, GNL separato dal metano, push fallito ora rosso; in mappa uno strato mancante non blocca gli altri, dati «{}» senza rete non rompono più (si riprova), stili creati una volta sola e carburanti/colonnine solo da vicino (zoom ≥ 10,5 / 9,5), niente strati doppi con tocchi veloci, colore dal solo prezzo self. Da guardare: primo giro del bot (MIMIT da GitHub Actions non provato da qui).

## v232 (11/12/2026) — Super Agente 2.0, quarta ondata: connettore unico dei repo e diario degli errori
- Francesco ha incollato altri pezzi della chat (3 priorità, tabella geografica, roadmap di 93 punti). Controllati i progetti nominati (analisi aggiornata nel doc «Proposte ChatGPT per Super Agente: analisi», sezione «Seconda tornata»): Catenivo e SFCGAL.js sbagliati o inesistenti, JuriFindIT senza licenza, Docling e OCRmyPDF solo server (idea per Actions), Villanova-2B-VL e italia-corpus da verificare.
- 🛰️ `scripts/radar.py`: connettore UNICO con «fornitori» (`FORNITORI`): GitHub, GitLab, Codeberg (Forgejo, licenza chiesta repo per repo), Hugging Face (solo aree IA e voce, licenza dai tag). Stesso formato per tutti (`_norm`), `fonte`, punteggio `salute` 0-100 (licenza libera, attività, popolarità); un fornitore che sbaglia non ferma gli altri; senza licenza scartati. Per aggiungerne uno basta una funzione. Fuori per scelta: CodeCommit e Azure Repos (account aziendali), Bitbucket, SourceHut, SourceForge (niente ricerca pubblica affidabile con licenza).
- `docs/radar.js`: filtro per piattaforma, etichetta della piattaforma e salute su ogni voce.
- 🧾 `docs/home.js`: diario degli errori (`diario_err`, ultimi 30, indirizzi senza parametri, ripetuti raggruppati) nel riquadro Salute, «Copia per Claude» e «Svuota»; non parte nulla in rete. `window.diarioErrori.annota`.
- Test: `replica/test/radar_bot.py` (fornitori finti, uno giù, senza licenza, nessuno risponde), `e2e/home_widget.py` (+2 controlli sul diario).
Controlli fatti: radar_bot, home_widget TUTTO OK, guardia_web, controlli_base, guardia_comandi, ESLint 0 errori. Revisione: riletta da me (nessun aiutante separato, regola della sessione).
- v232 (dopo il primo giro vero del Radar): Codeberg risponde 429 ai server di GitHub → al primo 429 la piattaforma è saltata per il giro (non si aggira); GitLab ordinata per stelle (prima per attività non trovava nulla). Primo giro: 91 GitHub + 27 Hugging Face.

## v233 (11/12/2026) — Super Agente 2.0, quarta ondata (parte 2): norme strutturate
- Francesco: «vai con la 2 e 3»: intelligenza normativa e GIS. Parte norme: bot `scripts/norme.py` + `norme.yml` (ogni mattina 5:17 UTC) dal corpus pubblico ahmeabd/italia-corpus (Markdown con intestazione; cartelle per tipo di atto, nomi dei file = titoli): legge 6 atti scelti (TUE DPR 380/2001, codice beni culturali 42/2004, ambiente 152/2006, contratti pubblici 36/2023, sicurezza lavoro 81/2008), divisi in articoli (`## Art. N` e `### Articolo N`), `docs/data/norme/<id>.json` + `indice.json`; ogni giorno confronta gli articoli (hash) e scrive le `modifiche` con testo di prima e di dopo; `SCHEMA` fa ripartire da zero senza false modifiche se cambia la lettura. Se il corpus non risponde non sovrascrive. L. 241/1990 non trovata (non è nelle cartelle lette): da cercare.
- ⚖️ `docs/norme.js` (Altro → Norme, `window.Norme`): cerca negli articoli (radice grezza, «art. 22», titolo pesa di più), «Cosa è cambiato» con parole tolte/aggiunte, «Confronta due testi» (incollati o due documenti della Biblioteca, `BIBLIO.testo(id)`; sui testi lunghi confronto per frasi). Nessuna IA.
- Test: `replica/test/norme_bot.py`, `e2e/norme.py` (8876, dati in `e2e/dati/norme/`).
Controlli fatti: norme_bot, e2e/norme, biblioteca, guardia_web, controlli_base, ESLint.

## v234 (11/12/2026) — Staffetta tra i modelli sul telefono
- Francesco ha detto sì alla proposta («la staffetta è bellissima, li scarico tutti o quasi»). `docs/locale.js`: `RUOLI`, `ruolo(domanda)`, `instrada()` dentro `genera()`: un solo modello alla volta in memoria (12 GB), scelto per il mestiere: casi difficili → Qwen 3.5 9B (solo col telefono in carica), scrivere → Ministral 3B, conti → Phi-4 mini, domande brevi → quello già in memoria (non si cambia), il resto → il modello scelto con «Usa». Solo modelli già scaricati (mai download di nascosto); se il modello del ruolo manca si ripiega sul modello di base; la staffetta non può mai impedire la risposta. `Locale.staffetta`.
- `docs/assistenti.js`: interruttore «Staffetta tra i modelli» con la tabella dei ruoli e l'ultima scelta nel pannello IA sul telefono; chiave `loc_staff` (nel backup). «Usa» azzera la scelta automatica.
- Test: `e2e/staffetta.py` (8877). Il cambio vero di modello richiede WebGPU: da provare sul telefono.
Controlli fatti: staffetta, home_widget, norme, biblioteca, guardia_web, controlli_base, ESLint.

## v235 (11/12/2026) — Archivio dei piani (PUC) per Comune
- Francesco ha scelto «Archivio PUC per Comune» (nessun servizio pubblico con i PUC dei Comuni campani: stanno come PDF sugli albi dei Comuni; SIT Regione, Vincoli in Rete e PCN non raggiungibili dal container). `docs/biblioteca.js`: ogni documento ha `comune` e `piano` (tipo del piano: PUC, PRG, PUA, RUEC, norme tecniche, piano paesaggistico), scelti al caricamento (elenco dei 550 Comuni da `confini_campania.json`) o cambiati dopo («Comune…»); ricerca «solo nei documenti di»; `BIBLIO.perComune`, `etichetta`, `apri({comune})`.
- `docs/mappa.js`: nella scheda del punto «🏛️ Piani di <Comune> nella Biblioteca» con tasto «Cerca nei piani» o «Carica il PUC» (apre la Biblioteca col Comune già scritto).
- Test: `e2e/piani_comune.py` (8878). Il tasto nella mappa non ha una prova automatica propria (serve il catasto): da guardare sul telefono.
Controlli fatti: piani_comune, biblioteca, home_widget, mappa_territorio, norme, guardia_web, controlli_base, ESLint.

## v236 (11/12/2026) — Registro delle attività e livelli di autonomia
- Dalla specifica «Super Agente» incollata da Francesco (confronto nel doc di analisi, sezione «Terza tornata»): `docs/registro.js` (Altro → Registro e autonomia, `window.Registro`). Registro: `reg_att` (ultime 400 righe, legate a catena SHA-256, `reg_base`/`reg_n` per le righe uscite), annotazioni in `contaUso` (domanda a una IA online: fornitore e modello, MAI il testo), copia di sicurezza, modalità riservata, cambi di livello; «Controlla il registro» vede righe cambiate o tolte in mezzo (non è a prova di manomissione: sta nel telefono). Livelli di autonomia 1-4 (`ass_livello`, `ass_livello_prima`): preimpostazioni che accendono/spengono `ass_auto`, `ass_coll`, `ass_entrano`, `ass_ufficio`, `ass_avvisi`, con «Annulla»; invii esterni, cancellazioni e operazioni finanziarie restano sempre con conferma.
- Test: `e2e/registro.py` (8879).
Controlli fatti: registro, home_widget, biblioteca, piani_comune, guardia_web, controlli_base, ESLint.

## v237-v238 (11/12/2026) — Ricette, fatti con stato, Biblioteca che si riempie da sola
- Francesco: «non ho il PUC e ho pochi documenti: vorrei che la Biblioteca fosse popolata dall'IA o in altro modo». `docs/biblioteca.js` `riempiAuto()`: dai dati pubblici che i bot leggono già (nessuna IA, nessun invio) entrano le norme di edilizia articolo per articolo (`data/norme`), le novità normative degli ultimi 120 giorni (`news.json`, solo titolo e sintesi con la fonte) e le sentenze TAR/CdS (`sentenze.json`). Documenti con `auto: true` (marchio «🤖 automatico», senza «Apri»), pezzi con `rif` («art. 6», «TAR Campania n. 123/2026») usato nella citazione al posto di «p. N»; si rimpiazzano ogni 7 giorni (`bib_auto_d`, interruttore `bib_auto`, «Aggiorna adesso»), partono da soli 25 s dopo l'avvio. Le IA non scrivono documenti: leggono quelli veri e li citano.
- `scripts/norme.py`: +12 atti (DM 1444/1968, DM 37/2008, DPR 151/2011, 59/2013, 31/2017, 160/2010, 412/1993, 445/2000, 327/2001, D.Lgs. 222/2016, 192/2005, 28/2011); max 15 file provati per atto. Le leggi ordinarie (L. 241/1990, L. 1150/1942) non stanno nel corpus (non c'è una cartella «Leggi»).
- PUC: non esiste un servizio pubblico unico; molti Comuni li pubblicano su Municipium (`<comune>-api.municipiumapp.it/s3/...`) o sul proprio sito (Napoli: static-www.comune.napoli.it). Nella mappa: «Cercalo online» (ricerca con il nome del Comune) accanto a «Carica il PUC».
- 📒 `docs/ricette.js` (Altro → Ricette, `ass_ricette`): procedura riuscita salvata da una pratica (problema, condizioni, passaggi, verifiche, errori, limiti, versione; senza nome del cliente), entra tra i modelli di nuova pratica (`MODELLI_PRATICA`, id `ric:`); condizioni/errori finiscono nella nota. `window.praticheTutte` in assistenti.js.
- 🕰️ `docs/fatti.js` (Altro → Fatti delle pratiche, `ass_fatti`): dati importanti con stato attuale / superato / da verificare; un valore nuovo per lo stesso dato rende «superato» il vecchio; `Fatti.istruzione(pid)` entra nel prompt dei tecnici (dentro `istrObiettivoPratica`, mascherato) con l'avviso di non usare i superati.
- Test: `e2e/biblioteca_auto.py` (8881), `e2e/ricette.py` (8880), `e2e/fatti.py` (8882); `e2e/biblioteca.py` ora spegne il riempimento automatico (`bib_auto=0`).
Controlli fatti: biblioteca_auto, biblioteca, piani_comune, ricette, fatti, registro, home_widget, norme, norme_bot, guardia_web, controlli_base, ESLint.

## v239 — Catalogo strumenti (quarta lista di ChatGPT)
- Nuovo `docs/catalogo.js` (Altro → Catalogo strumenti): una scheda per ogni IA online, ricerca web, ponte, modello sul telefono, pannello e bot, con cosa fa, dove gira, costo (zero), stato adesso e «se si rompe usa…». «Controlla tutto» non consuma richieste: guarda se le chiavi ci sono (mai mostrate) e se i dati dei bot sono freschi (`aggiornato`). Risultato annotato nel Registro. Prova: `replica/test/e2e/catalogo.py` (porta 8883).
- Analisi della lista nel documento «Proposte ChatGPT» (sezione Quarta tornata). Prossimi: bacheca pratiche, calcolatori, registri, regole «se…allora», chiavi cifrate.

## Elenco unico (11/12/2026, dopo la v239)
- Nuovo `replica/elenco-da-fare.md`: tutte le idee 1-41, le tornate, la quarta lista, le proposte rimandate e le piccolezze da provare, con stato, priorità e fonte. Da aggiornare a ogni versione.

## v240 — Pianificazione (quarta lista di ChatGPT)
- Nuovo `docs/pianifica.js` (Altro → Pianificazione): carico dei compiti nelle prossime 6 settimane e quelli in ritardo, linea del tempo di tutte le pratiche aperte, rischi da guardare (rischi alti del funzionario, compiti scaduti, attesa cliente da 7+ giorni, verifiche aperte) e ore lavorate (timer o minuti a mano, `ass_ore`, nella copia di sicurezza; annotate nel Registro). La bacheca a colonne e il cronoprogramma della singola pratica c'erano già.
- `praticheTutte` ora dà anche creata, fase, faseD, scadenze dei compiti, rischi e verifiche aperte. Prova: `replica/test/e2e/pianifica.py` (porta 8884).

## v241 — Altri calcolatori (quarta lista di ChatGPT)
- Nuovo `docs/calcoli2.js`: liquidazione IVA (mensile/trimestrale, credito da riportare, sotto 25,82 € non si versa), rata e costo di un mutuo (rata sul reddito, rata se il tasso sale di 1 punto), rendimento di un immobile in affitto, flusso di cassa e mesi di autonomia, computo metrico semplice (spese generali 15% e utile 10% se i prezzi sono «nudi», ribasso, IVA), costo vero di un'auto (al mese e al km). Si aggiungono a `CALCOLI.CALC` (compaiono per i tecnici giusti e l'IA può usarli con «CALCOLO:»). Ogni risultato mostra formula e avvertenza «simulazione». Quelli già esistenti (IRPEF, forfettario, ravvedimento, IMU, scorporo IVA…) non sono stati toccati.
- Prova: `replica/test/e2e/calcoli2.py` (porta 8885), con i numeri verificati a mano.

## v242 — Registri del mestiere (quarta lista di ChatGPT)
- Nuovo `docs/registri.js` (Altro → Registri del mestiere, `window.RegistriMestiere`): diario di cantiere, non conformità (aperta/risolta, rimedio entro), manutenzioni e garanzie (prossimo controllo, garanzia fino al), preventivi con listino (`voce; quantità` prende il prezzo dal listino, `voce; quantità; prezzo` lo scrive a mano, sconto e IVA, stati Bozza → Inviato → Accettato; le voci senza prezzo sono segnalate, mai inventate). Scadenze vicine in cima. Esporta in CSV. Chiavi `ass_reg_mest` e `ass_listino` (nella copia di sicurezza). Solo sul telefono, nessuna IA.
- Catalogo strumenti: aggiunte le schede di Pianificazione, Registri e Calcolatori. Prova: `replica/test/e2e/registri.py` (porta 8886).

## v243 — Regole automatiche (quarta lista di ChatGPT)
- Nuovo `docs/regole.js` (Altro → Regole automatiche, `window.Regole`): cinque tipi di regola (compiti in scadenza, pratica ferma, attesa del cliente, scadenze di manutenzioni/garanzie/non conformità dei registri, novità con una parola), 4 modelli pronti, storico «cosa è scattato». Girano sul telefono 40 s dopo l'avvio e ogni 30 min; ogni cosa avvisa una volta al giorno; l'unica azione è un AVVISO (niente azioni rischiose). Notifica del telefono solo se permessa e SENZA nomi di clienti («Compiti in scadenza: 2»). Chiavi `ass_regole` (nella copia di sicurezza), `ass_regole_st`, `ass_regole_vis`. Registro: annota «regola».
- Catalogo strumenti: scheda aggiunta. Prova: `replica/test/e2e/regole.py` (porta 8887).

## v244 — Cassaforte delle chiavi
- Nuovo `docs/cassaforte.js` (Altro → Cassaforte delle chiavi, `window.Cassaforte`): le chiavi delle IA e delle ricerche (`ass_*key`, `ass_piu`) si cifrano con una parola d'ordine (PBKDF2 SHA-256 310.000 giri + AES-GCM 256, WebCrypto; la chiave di cifratura sta solo in memoria). Chiusa = nessuna chiave in chiaro nel telefono; alla riapertura compare «Sblocca le chiavi» (o «Più tardi»). Chiusura automatica quando si esce dall'app (subito / 5 / 15 / 60 min, `ass_cass_min`); ogni chiusura cifra di nuovo anche le chiavi cambiate nel frattempo; prima di togliere il chiaro si PROVA a decifrare. Copia cifrata scaricabile e importabile. Fuori dalla cassaforte: `ass_h24_pw` (si rigenera da solo se manca: avrebbe rotto l'ufficio H24) e il token Telegram. Chiavi `ass_cassaforte`, `ass_cass_stato`, `ass_cass_min` (le prime due nella copia di sicurezza). Limite onesto: se il sistema chiude l'app di colpo le chiavi possono restare in chiaro fino alla riapertura.
- Catalogo strumenti: «Cassaforte chiusa: sblocca per usarla» invece di «manca la chiave». Prova: `replica/test/e2e/cassaforte.py` (porta 8888).

## v245 — Cassaforte: si disattiva e si riattiva a piacimento
- Testi del pannello più chiari («Disattiva la cassaforte», con spiegazione che si può riattivare, anche con una parola nuova, senza perdere le chiavi). Prova nuova in `e2e/cassaforte.py`: due giri completi attiva → chiudi → disattiva con parole diverse, chiave sempre intatta.

## v246 — Rapporto di zona (idea 26)
- Nuovo `docs/rapporto.js` (Altro → Rapporto di zona, `window.Rapporto`): per una pratica unisce scheda del luogo (vincoli, rischi, fasce, urbanistica, sismica, clima, catasto, valori), piani e documenti del Comune nella Biblioteca (`BIBLIO.perComune`), novità del Comune e norme edilizie degli ultimi 45 giorni, sentenze del TAR/CdS che nominano il Comune, appalti ANAC del Comune, fatti e appunti della pratica, e in fondo «Cosa non si è potuto verificare» (servizi muti, CDU, SITAP, piano mancante, pratica senza punto). Nessuna IA, niente esce dal telefono. Copia come testo o scarica una pagina HTML da stampare/salvare in PDF.
- `assistenti.js`: `window.praticaZona(id)` e `window.aggiornaLuogoPratica(id)` (usa la raccolta del luogo già esistente). Catalogo: scheda aggiunta. Prova: `replica/test/e2e/rapporto.py` (porta 8889).

## v247 — Mappe senza internet più capienti (idea 10)
- `mappa.js`: «📥 Zona offline» ricorda ogni zona salvata (`mappa_off_zone`, max 40), limite per salvataggio da 600 a 4000 immagini, tetto totale scelto (`mappa_off_conf`: 6000/20000/60000/150000), dettaglio «normale» o «ampio» (zona più larga, meno nitida). API `Mappa.zoneOffline` (elenco, conf, setConf, togli, urls); togliere una zona non cancella le immagini che servono a un'altra.
- Nuovo `docs/offline.js` (Altro → Mappe senza internet, `window.MappeOffline`): zone con data e dettaglio, totale immagini e spazio usato (`navigator.storage.estimate`), scelta tetto e dettaglio. Backup: le due chiavi sono incluse. Catalogo: scheda aggiunta.
- PMTiles non adottato (tavole vettoriali da costruire a parte + libreria nuova, non verificabile qui). Solo satellite Esri; mai scarico in blocco dei tasselli OSM (regole d'uso). Prova: `replica/test/e2e/offline.py` (porta 8890); `mappa_ondata4.py` ancora verde.

## v248 — Profili di lavoro nella Home
- `home.js`: tre tasti in cima alla Home (Lavoro = ordine automatico, Cantiere = scadenze e pratiche prima, niente notizie/IA/salute, Risparmio = solo giornata, scadenze, pratiche). Usano la stessa memoria di «Personalizza» (`home_w`) più `home_prof`; «Ordine automatico» toglie il profilo. Backup: `home_prof` incluso. API `HOME.applicaProfilo`. Prova: `e2e/profili.py` (porta 8891); `home_widget.py` verde.

## v249 — Comandi vocali nella barra della Home
- `home.js`: tasto 🎤 accanto a ➤ (dettatura `SpeechRecognition` it-IT, un tocco per parlare e uno per fermare). Alla fine il testo va in `esegui()`: nuovi comandi senza IA per i pannelli di Altro e per `profilo lavoro|cantiere|risparmio`; il resto va al tecnico come prima. Se la dettatura non c'è, la barra suggerisce il microfono della tastiera. CSS `.hm-mic`. Prova: `e2e/voce_home.py` (porta 8892, dettatura finta); `home_widget.py` verde. Da provare sul telefono vero.

## v250 — Calcoli tracciabili (idea 30)
- `calcoli.js`: sotto ogni calcolatore «📄 Scarica relazione» (dati inseriti, risultato, data, avvertenza) e «📎 Metti nella pratica» (nuova `window.aggiungiFattoPratica` in assistenti.js). Storico in `calc_storia` (ultimi 50, nel backup). Prova: `e2e/calcoli_relazione.py` (porta 8893); `calcoli2.py` verde. CI di v247-v249 verde su GitHub; `dopo_pubblicazione.py` non raggiunge il sito da qui (host bloccato), lo fa il robot «Salute app».

## v251 — Sopralluogo a voce (idea 24)
- Nuovo `docs/sopralluogo.js` (Altro → Sopralluogo a voce, `window.Sopralluogo`): scelta pratica, presenti, dettatura continua o testo, annotazioni numerate (la frase «stanza cucina: …» apre un titolo), relazione di sopralluogo senza IA (scarica .txt, mette un fatto nella pratica), tasto facoltativo per farla sistemare a un tecnico (usa `chiediAlVolo`). Bozza per pratica in `ass_sopr` (nel backup). Catalogo: scheda. Prova: `e2e/sopralluogo.py` (porta 8894, dettatura finta). Da provare sul telefono vero.

## v252 — Confronto in tabella (idea 21)
- Nuovo `docs/confronto.js` (Altro → Confronto in tabella, `window.Confronto`): modelli offerte/auto/immobili/zone, 2-4 opzioni, voci a piacere, per ogni voce «meglio più basso/più alto», cella migliore evidenziata, riepilogo «in vantaggio: X (n voci su m)», scarica .txt, mette un fatto nella prima pratica. Dati in `ass_conf` (nel backup). Catalogo: scheda. Prova: `e2e/confronto.py` (porta 8895).

## v253 — Dossier a più tecnici (idea 31)
- Nuovo `docs/dossier.js` (Altro → Dossier a più tecnici, `window.Dossier`): domanda complessa, scelta (o proposta con `smista`) di 2-4 tecnici, una richiesta per tecnico con ricerca web e il suo mestiere, poi sintesi del capo senza aggiungere norme proprie. Toglie codici fiscali, email e telefoni prima di uscire; non parte con `ass_riservato`. Ultimi 20 in `ass_dossier` (backup). `assistenti.js`: `window.DossierApi` (rispondi, figure, proponi, riservato). Catalogo: scheda. Prova: `e2e/dossier.py` (porta 8896, IA finta): le IA vere vanno provate sul telefono.

## README riscritto (idea 40)
- `README.md` descriveva ancora la vecchia rassegna: ora racconta le tre parti (app, bot, ponte), cosa c'è nell'app, l'installazione con i segreti veri, le regole e i file per chi lavora. Nessun cambio di codice, quindi nessuna nuova versione.
- Test vecchi riesaminati (altre_ia, ia_gratis_omniroute, indietro_audio): non falliscono per un errore dell'app ma perché cercano tasti di schermate cambiate (la Home è la prima schermata, SambaNova e altre IA sono state tolte). Vanno riscritti, non corretti: restano in elenco.

## v254 — Foto nel sopralluogo
- `sopralluogo.js`: tasto 📷 Foto (fotocamera o galleria, anche più foto): ogni foto diventa una annotazione con il testo scritto in quel momento; ridotta a 1280 px JPEG e salvata in IndexedDB `sa_sopr` (solo sul telefono, NON nel backup). Miniatura nell'elenco, «Con foto (pagina)» scarica una pagina HTML con le immagini dentro; togliere l'annotazione o iniziare un nuovo sopralluogo cancella le foto. Prova: `e2e/sopralluogo.py` (foto finta).

## v255 — Testo in tabella per Excel (idee 4 e 33)
- Nuovo `docs/tabelle.js` (Altro → Testo in tabella per Excel, `window.Tabelle`): incolla un elenco o una tabella (o scegli un documento della Biblioteca); riconosce da solo tabulazioni, «;», «|» o spazi multipli, mostra l'anteprima con i totali delle colonne di numeri all'italiana, scarica un .csv (separatore «;», BOM, numeri con la virgola) o copia per Fogli Google. Catalogo: scheda. Prova: `e2e/tabelle.py` (porta 8897). Limite: i testi della Biblioteca spesso non hanno le righe separate; da foto (OCR di tabelle) e vero .xlsx restano da fare. Verificato che il confronto di due PDF della Biblioteca esiste già dalla v233.

## v256 — Visura → mappa (idea 23)
- Verificato che foto/PDF della visura → OCR sul telefono → dati (comune, foglio, particella, sub, categoria, rendita) con la riga di prova → fascicolo e pratica esisteva già (`attrezzi.js`, `leggiDocumento`/`salvaOCR`). Aggiunto il passo mancante: dopo «Salva nel fascicolo», se ci sono foglio e particella, compare «✅ Salvato nel fascicolo… 🗺️ Vedi sulla mappa» (`A.ocrMappa`). Prova: `e2e/ocr_vero.py` (OCR vero su `img/visura.jpg`, porta 8792) ora controlla anche la proposta della mappa.

## v257 — Excel vero (.xlsx) dalle tabelle
- `tabelle.js`: tasto «Scarica Excel (.xlsx)» con la libreria già presente (`vendor/xlsx-0.18.5`, caricata solo quando serve); i numeri all'italiana diventano numeri veri, la prima riga resta intestazione. Il .csv resta. Prova: `e2e/tabelle.py` apre lo zip e controlla i valori.

## v258 — Missioni (idea 22)
- Nuovo `docs/missioni.js` (Altro → Missioni, `window.Missioni`): l'utente scrive cosa controllare (frase generale, senza nomi di clienti) e la frequenza (ogni giorno, ogni 3 giorni, un giorno fisso della settimana, ogni mese). Ad app aperta (40 s dopo l'avvio e ogni 30 min) la prima missione in scadenza parte: `DossierApi.rispondi` con ricerca web (regola 1), formato IMPORTANTE sì/no + sintesi + fonti. Un «sì» senza link diventa «da verificare». Registro di tutti i controlli (ultimi 15) e voce nel registro attività. Notifica senza nomi, tetto 4 controlli automatici al giorno, niente con `ass_riservato`. `assistenti.js`: `DossierApi.haIA`. Chiave `ass_missioni` nel backup. Prova: `e2e/missioni.py` (IA finta, porta 8898). Limite: ad app chiusa non gira (servirebbe il Worker).

## v259 — Bacheca degli eventi e azioni da approvare («sistema nervoso», primo passo)
- Nuovi `docs/eventi.js` (`window.Eventi`: emit, on con «*» e prefissi «tipo.*», ultimi; ultimi 60 in `ass_eventi`) e `docs/approvazioni.js` (Altro → Azioni da approvare, `window.Approvazioni`: proponi, registra, decidi; tipo «fatto» pronto; proposte 30 giorni, niente doppioni, storico, sezione «Cosa è successo»; chiave `ass_appr` nel backup). Regola: un modulo automatico PROPONE, Francesco approva, l'app esegue e scrive nel registro attività.
- Collegamenti: `aggiungiFattoPratica` emette `pratica.fatto`; Regole emette `regola.avviso`; Missioni emettono `missione.<esito>` e, se importante, propongono «Salva la novità» (alla pratica scelta in approvazione). Home: riquadro «✅ Da approvare» (solo se c'è qualcosa, subito sotto la barra) e comando vocale «approva». Catalogo: scheda. Prova: `e2e/approvazioni.py` (porta 8899); home_widget, profili, voce_home, missioni, regole, catalogo, calcoli_relazione verdi.

## v260 — Missioni nell'ufficio H24
- `replica/ponte-cloudflare.js`: `missioniH24` (giro dell'ora, dopo l'amico di fiducia): legge `dati.missioni` e `dati.sisMiss` sincronizzati dall'app, sceglie la missione in scadenza (giorno fisso con fuso di Roma, oppure ogni N giorni), una all'ora, max 3 al giorno (`miss_st`), ricerca web SEMPRE (come l'amico di fiducia: Tavily/Exa/…, poi Gemini con web; senza ricerca web non lavora e lo scrive), «sì» senza fonte = da verificare, risultati in `miss_ris` (rotta `risultati` + `presi`), notifica ntfy e Telegram senza il testo della missione. Se fallisce riprova dopo 6 ore.
- App: `Missioni.perH24()` / `applicaH24()` / `registraEsito()` (stesso registro e stessa proposta da approvare del controllo sul telefono; un risultato già applicato non si ripete); `h24Chiama("sync")` manda missioni e istruzioni, `h24Ritira` le applica. `PONTE_CODICE` aggiornato. Prove: `worker/missioni_h24.mjs` (nuova) + le altre prove del Worker verdi; `e2e/missioni.py` esteso.

## v261 — Backup completo (.zip) con allegati, foto e Biblioteca
- Nuovo `docs/backup.js` (Altro → Backup completo, `window.Backup`): crea un file .zip (scritto a mano, senza librerie) con `MANIFEST.json`, `copia.json` (pratiche, clienti, impostazioni), `allegati/<id>` come file veri, `foto-sopralluogo/<id>` e `biblioteca/` (schede, testi e PDF originali). Le chiavi delle IA NON ci sono (solo impostazioni in elenco). Lo zip non è cifrato: l'app lo scrive. Il ripristino aggiunge solo ciò che manca (nessun doppione, anche se si ripete); un file sbagliato viene rifiutato. Scrive nel registro attività, emette `backup.fatto`, salva `ass_ultimo_backup`.
- `assistenti.js`: `esporta()` ora usa `costruisciBackup(inline)` e `applicaBackup` (stesso ripristino per .json e .zip), `window.BackupApi`; il vecchio .json funziona come prima (riprovato). Tolto un `importa` doppio rimasto (lo trovava ESLint). `sopralluogo.js`: `fotoIds/fotoPut/fotoEsiste`. `biblioteca.js`: `esportaTutto/importaTutto`.
- Prova: `e2e/backup.py` (porta 8900): zip valido (`zipfile.testzip`), chiave segreta assente, ripristino su profilo pulito di pratica, allegato, foto e Biblioteca. Verdi anche approvazioni, home_widget, catalogo, sopralluogo, missioni.

## v262 — Archivio delle versioni dei documenti (Biblioteca)
- `biblioteca.js`: caricare un documento con lo stesso nome di uno già in uso lo rende «versione 2» (3…): campi `serie`, `ver`, `rimpiazzato`. La vecchia versione resta nell'archivio (apribile, eliminabile) ma NON entra più nell'indice di ricerca né nel contesto dei tecnici, così citano sempre la versione in vigore. Il nuovo eredita Comune, piano e «riservato» della precedente. Pulsanti: «Cosa è cambiato» (confronto per frasi con `Norme._confrontaFrasi`, parti nuove e tolte) e «Rimetti in uso» (scambia la serie). Eliminando la versione in uso torna in uso la precedente. Il backup .zip porta già i nuovi campi. Prova: `e2e/biblioteca_versioni.py` (porta 8901); biblioteca, biblioteca_auto, backup, norme verdi. Cifratura del backup rimandata (scelta di Francesco, 12/12).

## v263 — Wiki della Biblioteca (registro dei collegamenti)
- Nuovo `docs/wiki.js` (Altro → Wiki della Biblioteca, `window.Wiki`): legge i testi dei documenti in uso (non quelli automatici, salvo spunta) e riconosce le norme citate (D.P.R., D.Lgs., L., L.R., D.M. con numero/anno, anche «n. 380/01»; una L.R. non conta anche come L.). Viste: 📜 Norme (quali documenti la citano, con «citate ma non in Biblioteca»), 📄 Documenti (norme citate, documenti collegati per norme in comune o stesso Comune, quelli senza collegamenti), 📍 Comuni (documenti e pratiche, tasto per aprire la pratica). «Scarica la Wiki (.md)» con [[collegamenti]]. Riferimenti in cache `wiki_ref` (per data del documento), calcolo sul telefono, nessuna IA. Catalogo: scheda «Wiki». Prova: `e2e/wiki.py` (porta 8902); catalogo, home_widget, biblioteca_versioni verdi.

## v264 — Gestore delle IA sul telefono
- Nuovo `docs/gestore-ia.js` (Altro → IA sul telefono, `window.GestoreIA`): una schermata sola con gli 8 modelli del catalogo di `locale.js` (scaricato o no, GB, ⭐ in uso, velocità provata) e i tasti Usa/Scarica e usa, ⏱️ Prova, 🗑️ Togli (doppio tocco). Spazio usato dall'app, batteria, supporto della scheda grafica, «Proteggi i dati» (`storage.persist`), «Libera spazio» (toglie tutti tranne quello in uso, doppio tocco), staffetta, consiglio dai risultati VERI delle prove (il più veloce con prima parola entro 10 s). Niente si scarica da solo. Registro attività per usa/togli/libera. Catalogo: scheda «IA sul telefono». Il pannello in Studio → Avvisi resta com'è. Prova: `e2e/gestore_ia.py` (porta 8903, Locale simulato: nel browser di prova non c'è WebGPU); non provato sul telefono vero. Non fattibile dal browser: temperatura e RAM reale.

## v265 — Radar con classifica «utile per te»
- `scripts/radar.py`: nuova `utilita(v)` (0-100, solo parole chiave, niente IA): + gira nel browser (JS/TS, wasm, webgpu, onnx…), + temi dell'app (PDF, OCR, catasto, BIM, voce, mappe, ricerca nei documenti, Excel, edilizia…), + Italia, + offline/privacy; − server/Docker/scraper con browser senza testa, − lingue da computer (Go, Rust, Java…) o Python senza wasm, − modelli Hugging Face da 7 miliardi in su («troppo grande per il telefono»), − licenza non libera. Ogni voce ha `utile`, `voto` (65% utilità + 35% salute; ordine del file, +5 ai nuovi), `perche` (motivi in italiano); il file ha `consigliati` (voto ≥ 60 e licenza libera, max 8).
- `docs/radar.js`: «utile per te N/100», riga «Perché: …», filtro «⭐ Solo i consigliati». Dati vecchi senza voto funzionano come prima. Prove: `radar_bot.py` (6 prove nuove sulla classifica), `e2e/radar_voti.py` (porta 8904), `vicende_radar.py` ancora verde. Provata a freddo sui 118 repo già nel file: in testa strumenti per PDF/OCR/browser, in coda modelli da miliardi e programmi da computer. Il file dati si aggiorna al prossimo giro del Radar (lanciato a mano dopo la pubblicazione).

## v266 — Modulo Cantiere (primo dei «moduli nuovi» sopra bacheca e approvazioni)
- Nuovo `docs/cantiere.js` (Altro → Cantiere, `window.Cantiere`, chiave `ass_cantieri` anche nel backup): un cantiere per lavoro (con pratica collegata facoltativa). 📈 Voci e SAL: voci di lavorazione con importo e % eseguita (si salva e si ricalcola MENTRE si scrive), IVA e ritenuta le scrive Francesco (l'app calcola, non decide il trattamento fiscale), «Emetti il SAL n.»: importo del periodo = lavori cumulati − SAL precedente, ritenuta, IVA, da pagare; storico, copia, .csv, annulla l'ultimo. 💶 Costi per categoria contro il budget (avviso budget superato, utile finora e previsto). 📦 Magazzino: carico/scarico, scorta minima, avviso sotto scorta. 🦺 Sicurezza: elenco documenti tipici (POS, PSC, notifica preliminare, DURC, assicurazione, idoneità imprese) con scadenza.
- Sul bus: eventi `cantiere.sal` e `cantiere.scadenza` (una volta al giorno per documento entro 14 giorni); il SAL emesso PROPONE «Scrivi nella pratica» nelle Azioni da approvare (tipo «fatto»). Comando vocale «cantiere/magazzino/sal» nella barra Home. Catalogo: scheda.
- Lezione tecnica: ridisegnare la schermata quando un campo perde il fuoco fa perdere il tocco sul tasto subito dopo (serve due volte). Qui le somme e il tasto SAL si aggiornano sul posto, senza ridisegnare. Prova: `e2e/cantiere.py` (porta 8905) con il caso reale «scrivo la percentuale e tocco subito il tasto».

## v267 — Coda delle approvazioni completa (regole, tecnici, dossier) e frasi libere nella barra della Home
- **Punto 1, sistema nervoso.** `regole.js`: oltre ad avvisare, le regole «compiti in scadenza», «pratica ferma» e «cliente non risponde» PROPONGONO di scrivere la cosa nella pratica giusta (tipo «fatto» con `dati.pid`), una sola volta per caso (`ass_regole_prop`), max 5 a giro; con la pratica già selezionata nel menu. `dossier.js`: «Metti nella pratica» ora passa dalla coda (prima scriveva da solo sulla prima pratica). `assistenti.js`: `richiesteTecnici()` (richieste «posso entrare?», «ho i dati per il documento» ancora senza risposta, da tutte le pratiche) e `rispondiRichiesta(pid, i, sì|dopo|no)` (con «sì» apre la pratica). `approvazioni.js`: sezioni «🧑‍💼 I tecnici aspettano te» (Sì/Dopo/No), «📝 Proposte», «📋 Compiti ancora aperti nelle pratiche» (con Apri); `conta()` include le richieste dei tecnici, quindi il riquadro «Da approvare» della Home le segnala.
- **Punto 3, frasi libere.** Nuovo `docs/comandi.js` (`window.Comandi.prova(q)`), usato da `esegui()` in `home.js` PRIMA di mandare la frase al tecnico: «apri la pratica Rossi» (se più pratiche somigliano, chiede quale; se non trova, lo dice), «aggiungi un compito alla pratica X: …», «ricordami di … per X tra 3 giorni» (la data in fondo va al compito), «scrivi nella pratica X: …», «cosa scade oggi/domani/questa settimana», «quali pratiche sono ferme», «chi aspetta il cliente», «compiti aperti», «quante pratiche», «come vanno i cantieri». Nessuna IA, i nomi non escono dal telefono; scrive solo con ordini espliciti; il resto va al tecnico come prima. Risposta sotto la barra con righe toccabili. `assistenti.js`: `aggiungiCompitoPratica(id, testo)` (data da `dataDaTesto`). Le frasi con «pratica» non vanno più al giro dei pannelli (PAN).
- Prove: `e2e/coda_tecnici.py` (porta 8906), `e2e/comandi_liberi.py` (porta 8907, controlla anche che nessuna frase vada all'IA e nessuna richiesta online), `dossier.py` aggiornata (non scrive da solo), home_widget, voce_home, profili, catalogo, approvazioni, regole, cantiere, missioni verdi. Non provato: il «Sì» a una richiesta di un tecnico (parte l'IA).

## v268 (12/12) — Finanza, umore delle notizie e regia dei tecnici (dalle idee 1-4, 6-11 e 13 dei 12 repo)
- **Idee 1-4 · `docs/finanza.js`.** Profilo del cliente per pratica (`ass_fin_prof`: orizzonte, perdita sopportabile, scorta, esperienza, obiettivo, somma; il livello è la risposta più prudente). Regole fisse nel prompt dei tecnici finanziari (`patrimonio`, `mutui`, `immobiliare`, `azienda`): informare e confrontare, mai «compra X» sugli strumenti finanziari (albo OCF), consigli specifici su conti deposito, mutui, immobili, fisco, bonus. Ogni cifra con fonte e data: sotto la risposta compare l'avvertenza fissa e l'elenco delle cifre senza fonte (tasto «da verificare» → Fatti). «📈 Tavolo d'investimento» = Decisione a 4 voci con le lenti della finanza. Calcolatori nuovi in `calcoli2.js`: confronto mutui con TAEG e scenari di un investimento (male/medio/bene, al netto di costi, tasse, bollo, inflazione). Telegram: regole e avvertenza nel Worker.
- **Idea 6 · `docs/umore.js`.** Clima delle notizie per 5 settori (parole dei titoli, 7 giorni contro i 7 prima, niente IA); entra nel prompt finanza come nota grezza, non come previsione.
- **Idee 7-11 · `docs/regia.js`.** Contatore delle richieste visibile ai tecnici (livello ampio/ridotto/scarso; la regola di lunghezza vale solo in chat), corsia veloce/approfondita (solo chat semplice), domande «🙋 Prima di consigliarti» una volta sola per pratica, guida passo-passo solo per i modelli piccoli in chat, «prova prima di dire fatto», autodiagnosi dei lavori falliti nel registro dei problemi (causa + rimedio). Idea 13 era già in v210.
- Chiavi nuove nella copia di sicurezza: `ass_fin_prof`, `ass_adatta`. `PONTE_CODICE` rigenerato.
- **Controlli fatti:** `controlli_base.py` TUTTO OK, `guardia_web.py` OK, ESLint pulito, `e2e/finanza_regia.py` (porta 8908, ~45 controlli) TUTTO OK, vicini (calcoli2, fatti, catalogo, home, dossier, approvazioni, backup, comandi_liberi, missioni, chat_regole_semplici, profili, coda_tecnici, amico_fiducia) OK, 13 prove del Worker OK. Revisore separato: 5 punti da correggere, tutti corretti: (1) profilo finanziario ora passa da `maschera()` e il campo obiettivo avvisa «senza nomi»; (2) guida passo-passo solo in chat; (3) la regola «max 12 righe» solo in chat; (4) domande di chiarimento una volta sola guardando tutta la pratica; (5) l'etichetta corsia non è più una variabile globale ma un oggetto per chiamata. Dubbi: errori di `istrNuove` ora vanno in `ass_problemi` e restano le regole già calcolate; Telegram tagliato a 2900 caratteri più avviso. Non corretti: corsia «veloce» per frasi brevi (scelta di Francesco, solo chat), regole finanza nei lavori JSON (l'istruzione di formato viene dopo, rischio basso), regole finanza nel Worker H24 fuori da Telegram (da fare). CodeQL: API 403, si guarda il run.


## v269 — Incarichi: il cervello centrale (12/12)
- Nuovo `docs/orchestra.js` (Altro → Incarichi, `window.Orchestra`, dati `ass_incarichi`, nel backup): un lavoro complesso diventa un piano a passi (al massimo 5; Biblioteca + fino a 3 tecnici), mostrato con il numero di richieste prima di partire. L'IA propone il piano in JSON, l'app lo ripulisce (tecnici inesistenti scartati, dipendenze solo all'indietro); se l'IA non risponde c'è un piano fisso.
- Ogni tecnico legge i risultati dei passi da cui dipende. Un passo vale solo con risposta ≥80 caratteri; fonti raccolte (link e citazioni Biblioteca), altrimenti «da verificare». Lo stato finale («Completo» / «Incompleto: N passi non riusciti») è calcolato dai passi, mai dal testo dell'IA.
- Salvataggio dopo ogni passo; «Riprendi» rifà solo i passi non finiti; un incarico lasciato «in corso» diventa «fermo». Modalità riservata: non parte. Non scrive nelle pratiche: «Salva nella pratica» passa dalla coda delle approvazioni. Evento `incarico.finito` e riga nel registro attività.
- Barra Home: «incarico: …» apre il pannello con il testo (Comandi). Scheda nel Catalogo.
- Prova `e2e/orchestra.py` (porta 8909). Piano generale del 12/12 fuso in `elenco-da-fare.md` sezione 6; la sicurezza approfondita (cifratura ecc.) è rimandata a fine percorso.

## v270 — Incarichi con controllore (12/12)
- Dopo ogni passo di un tecnico, una seconda IA DIVERSA (`evita` = modello che ha scritto) ricontrolla norme, importi e scadenze con il doppio controllo dello Studio (`DossierApi.controlla`). Dubbi → passo «da verificare» con i punti; controllore muto → «non controllato». Esito finale «Completo, ma N passi da verificare». Casella per incarico per spegnerlo (+1 richiesta per tecnico). La sintesi del capo riceve i dubbi. Prova: `e2e/orchestra.py`.

## v271 — Esami settimanali delle IA (12/12)
- Lo storico degli esami (`ass_esami_storia`, ultime 12 volte) con ▲▼ rispetto all'esame prima nella tabella dei voti. Esame automatico una volta a settimana, 90 s dopo l'apertura, solo se l'app è libera, non è accesa la modalità riservata e l'interruttore «Esame ogni settimana» (`ass_esame_auto`, nelle chiavi) è sì. `window.EsamiIA`.
- `punteggio(id)` del giro ora somma l'ultimo esame (entro 14 giorni), peso massimo ±0,15: le IA che sbagliano le domande note scendono nel giro. Prova `e2e/esami_settimana.py` (porta 8910).
- Non fatto: esame per mestiere (domande di fisco, sicurezza ecc.) e scelta del modello per tipo di compito: resta nel punto 3 del piano.

## v272 — Ricerca universale nella barra (12/12)
- Nuovo `docs/ricerca.js` (`window.Ricerca.ovunque`): «trova ovunque …» / «cerca tutto …» nella barra della Home cerca insieme in pratiche (titolo, note, fatti, compiti), Biblioteca (con pagina) e notizie, senza IA e senza richieste; «sismica» trova anche «sismico». Righe cliccabili (pratica, notizia, Biblioteca). Chip d'esempio «trova ovunque sismica». Prova `e2e/ricerca_ovunque.py` (porta 8911).
- FunctionGemma (scelta dello strumento con un modello piccolo) NON integrato: dal container non si può scaricare né provare un modello sul telefono; resta DA PROVARE isolato, sul telefono di Francesco, prima di entrare nell'app.

## v273 — Altro a indice per aree (12/12, ritocco grafico ondata 1)
- Nuovo `docs/altro.js` (in `index.html` e in `SHELL` di `sw.js`): le 41 righe di «Altro» non cambiano e non si cancellano, vengono solo spostate dal codice in 9 aree (`AREE`). Ricerca in cima (titolo + descrizione), «Usati di recente» (chiave `altro_rec`, ultime 8, mostra 4), riquadri con una tinta per area (variabile `--h`), pagina d'area con «‹ Altro». Un tocco su «Altro» in basso riporta all'indice. Righe non assegnate finiscono in Impostazioni.
- `theme.js` mette la classe `sc` su `<html>` quando il tema è scuro (serve alle tinte). Stili in fondo a `style.css` (blocco v273), animazioni spente con «riduci movimento».
- Prova: `e2e/altro_hub.py` (porta 8931; con Chromium del container: `PW_CHROMIUM=/opt/pw-browsers/chromium`). Controlli fatti: 41 voci presenti, Biblioteca e Cantiere si aprono dalle aree, ricerca e «nessun risultato», guardia web e controlli_base verdi.

## v274 — Linguaggio visivo comune su Home e Studio (12/12, ritocco grafico ondata 2)
- Blocco «v274» in fondo a `style.css`: ogni riquadro della Home (`.hm-w[data-hm-w=…]`) e ogni tasto della griglia dello Studio (`.ass-sez-b[data-ass-…]`) ha una tinta (`--h`) con icona in pastiglia (variabili `--t-bg`/`--t-fg`, chiaro e scuro con la classe `sc` di v273). Tasto premuto = leggero rimpicciolimento; animazioni spente con «riduci movimento». Nessun cambio di codice JS, nessuna voce toccata.
- Controlli fatti: `e2e/altro_hub.py`, `barra_studio.py`, `comandi_liberi.py` verdi; guardia web, controlli_base ed ESLint verdi.

## v275 — Pratiche, Rubrica, Notizie e scheda pratica nello stesso stile (12/12, ritocco grafico ondata 3: «grafica finita»)
- Nuovo `docs/tinte.js` (in `index.html` e `SHELL`): dà a ogni `.ass-faldone` (pratica o cliente) e a ogni `.grp-head` (gruppo di notizie) una tinta stabile `--h` ricavata dal nome; solo aspetto, nessun dato o tasto toccato. Blocco «v275» in fondo a `style.css`: icone in pastiglie, tasti che si premono, scheda attiva della pratica (`.ass-ptabs`) con la tinta della sua sezione, tema chiaro e scuro.
- Controlli fatti: `altro_hub.py`, `barra_studio.py`, `comandi_liberi.py`, controlli_base, guardia web, ESLint.

## v276 — Contratti (13/12, dopo il rinnovo grafico)
- Nuovo `docs/contratti.js` (Altro → Documenti e Biblioteca → Contratti, `window.Contratti`): da un documento della Biblioteca o da un testo incollato, SENZA IA, ricava date (due formati), importi, durate/preavvisi e 15 tipi di clausole (penale, caparra, recesso, risoluzione, rinnovo automatico, foro, garanzie, mora, cessione/subappalto, esclusiva, modifica unilaterale, manleva, riservatezza, pagamenti, collaudo) con la frase originale; avvisi su formule sbilanciate; dice cosa NON ha trovato (recesso, risoluzione, foro). Facoltativo: l'avvocato commenta le clausole (1 richiesta, testo mascherato, non parte in modalità riservata).
- Le date possono diventare compiti: nuovo tipo `compito` nella coda delle approvazioni (scegli tu la pratica). Prova `e2e/contratti.py` (porta 8912); `altro_hub.py` ora conta 42 voci.
- Le scansioni erano già lette dalla Biblioteca con Tesseract (max 60 pagine): non rifatto.

## v277 — Tasto Indietro: ogni livello si chiude da solo (12/12, correzione)
- Causa: `unPassoIndietro()` (app.js) conosceva solo mappa, biblioteca, scanner, radar, verifiche; tutti gli altri pannelli (`.sk-ov`: Cantiere, Norme, Fatti, Incarichi, Contratti…) e le aree di Altro non erano gestiti, quindi Indietro cambiava scheda dietro il pannello aperto o, dalla Home, chiedeva di uscire. Nuova `chiudiPannelloAperto()`: chiude l'ultimo `.sk-ov` col suo tasto «Chiudi» (un livello per volta), il foglio dei colori e l'area aperta di Altro (`Altro.inArea()`); i pannelli futuri con classe `.sk-ov` e tasto aria-label «Chiudi…» sono coperti da soli. Dalla Home resta «Vuoi chiudere l'app?».
- Prova `e2e/indietro.py` (porta 8931): fallisce senza la correzione, passa con. Controlli fatti: controlli_base, guardia web, ESLint.

## v278 — «Il polso dello studio» nella Home e pannelli nello stesso stile (12/12, ritocco grafico ondata 4)
- Nuovo `docs/polso.js` (in `index.html` prima di `home.js`, in `SHELL`): riquadro «polso» della Home (`NOMI.polso`, `W.polso`, subito dopo «Da approvare» nell'ordine automatico) con 6 tessere cliccabili e tinte: carico dei prossimi 7 giorni (mini grafico a barre, ritardi in rosso → Agenda), pratiche aperte/ferme/in attesa del cliente (barra a segmenti → Pratiche), automazioni (missioni + incarichi attivi → Missioni), richieste IA di oggi (da `ass_uso` → pannello chiavi), dati e fonti (ore dall'ultimo aggiornamento, `state.aggiornato` nuovo in app.js; → Fonti), cantieri aperti + meteo di Caserta (Open-Meteo via `Geo.chiama`, al massimo 1 volta l'ora, chiave `polso_meteo`; se non arriva resta «meteo non disponibile» → Cantiere). Tutto calcolato sul telefono: nessuna richiesta all'IA.
- Pannelli `.sk-ov`: titolo sticky con icona in pastiglia, campi/select/textarea/tabelle con lo stile dell'app (selettori `:where`, facili da sovrascrivere).
- Prova `e2e/polso.py` (nessuna chiamata alle IA, tessere cliccabili). Controlli fatti: controlli_base, guardia web, ESLint, `altro_hub.py`, `indietro.py`.

## v279 — Tabelle da una foto (13/12)
- In Altro → Testo in tabella c'è «📷 Da una foto»: la foto si legge SUL TELEFONO con Tesseract (lo stesso della Biblioteca, anche senza internet; grigio e contrasto prima della lettura) e le colonne si ricostruiscono dalla posizione delle parole (`Tabelle.righeDaParole`: righe alla stessa altezza, colonna = spazio più largo di una lettera e mezza). Poi anteprima con totali, correzione a mano, .xlsx/.csv come prima. Nessuna IA, nessuna richiesta, la foto non esce. Prova `e2e/tabelle_foto.py` (porta 8913) con lettura vera di una foto finta.
- Non fatto: raddrizzare foto storte e tabelle con celle unite (resta da provare sul telefono vero).

## v280 — Cantiere: imprese e mezzi, giornale, lista da ordinare (13/12)
- In Altro → Cantiere due schede nuove: «👷 Imprese e mezzi» (squadre, subappaltatori, attrezzature con la scadenza che conta: DURC, assicurazione, verifica; avviso sulla bacheca 14 giorni prima, `cantiere.scadenza`) e «📝 Giornale» (rapporto del giorno: presenti, meteo, lavori, problemi; copia o proponi per la pratica dalle approvazioni). Nel magazzino: «Copia la lista da ordinare» (si riporta la scorta a due volte il minimo). Tutto in `ass_cantieri`, già nel backup, nessuna IA. Prova `e2e/cantiere_registri.py` (porta 8914).
- Non fatto: ordini ai fornitori con stato, documenti di accesso in automatico, rapporti fotografici e contabilità (punti 19-20 del piano), voce/foto dentro il giornale.

## v281 — Esame per mestiere e scelta dell'IA per compito (13/12)
- L'esame delle IA ha 5 domande in più, una per mestiere (fisco, sicurezza, legale, lavoro, ambiente; risposte stabili nel tempo). Il risultato per settore sta in `ass_esami[id].s` e si vede nella tabella dei voti («mestieri: ✓fisco ✗sicurezza…»). L'esame ora costa circa 11 richieste per IA (prima 6).
- Nel giro delle IA (`rispondiRiserve`) il punteggio diventa `punteggioPer(id, opz, settore)`: il mestiere viene dalla figura della pratica o del tecnico chiamato (`settoreDi`), +0,12 a chi ha risposto giusto in quel settore, −0,12 a chi ha sbagliato (esame non più vecchio di 21 giorni); nei lavori leggeri conta di più la velocità dell'esame. Pesi piccoli: nessuna IA esclusa; geometra/ingegnere/architetto ecc. restano sull'esame base. Prova `e2e/esami_settimana.py`.
- Prove vecchie sistemate perché la nuova Altro nasconde le righe: `gestore_ia.py`. NON toccata: `home_widget.py` (assertion «le scadenze salgono subito sotto la barra»): fallisce già senza queste modifiche, per il nuovo layout della Home (v278).

## v282 — Cantiere: documenti d'accesso e rapporto del periodo (13/12)
- Per ogni squadra o subappaltatore (scheda «Imprese e mezzi») c'è la lista degli 8 documenti per l'ingresso in cantiere (visura, DURC, DVR, POS, idoneità tecnico-professionale, lavoratori e formazione, RC, nomine) da spuntare: conteggio, «✅ pronta» e «Copia la richiesta dei documenti mancanti» (testo per WhatsApp/email).
- Scheda «Giornale» → «Rapporto del periodo»: file HTML con giornale, SAL, imprese e fino a 12 foto scelte al momento (ridotte a 900 px, restano solo dentro il file); si apre e si salva in PDF con «Stampa». Nessuna IA. Prova `e2e/cantiere_registri.py` (estesa).
- Non fatto: contabilità oltre al SAL, ordini ai fornitori con stato, raccolta automatica dei documenti dalle imprese.

## v283 — Grafica: richieste IA su 7 giorni, stato dei bot, collegamenti, pannelli e prova della Home (12/12)
- Polso (`polso.js`): la tessera «Richieste IA oggi» mostra le barre degli ultimi 7 giorni da `ass_uso_storia`. Nuovo riquadro Home «Stato dei bot» (`W.bot`, `Polso.bot`, prima di «Intelligenze artificiali»): legge `data/status.json` (fonti in regola, quelle in difficoltà con l'errore, ultimo giro) e `data/sentinelle.json` (pagine leggibili, cambiate nelle 24 ore), con tasti Fonti e Sentinelle. Nessuna IA. Il meteo, se non arriva, riprova dopo 15 minuti (`polso_meteo_err`) invece che a ogni ridisegno.
- Collegamenti: sotto ogni pratica di «Pratiche da seguire» e «Scadenze» due tasti, «Faldone» (`apriPraticaStudio(pid, "doc")`, nuovo secondo parametro) e «Mappa» (`apriMappaPratica`, solo se la pratica ha un punto: `praticaHaPunto`).
- Pannelli `.sk-ov`: righe `.bib-r` come card, titoli di sezione, caselle e selettore file nello stile dell'app, livelli del registro come card.
- Prova della Home `e2e/home_widget.py` riscritta sul nuovo ordine (polso subito dopo la barra, scadenze dopo il polso; il lancio usa `PW_CHROMIUM` se c'è) — era l'unica rossa. `e2e/polso.py` estesa (grafico, bot, tasti Faldone e Mappa).

## v284 — Persona e famiglia (13/12)
- Nuovo `docs/famiglia.js` (Altro → Finanza e calcoli → Persona e famiglia, `window.Famiglia`, dati `ass_famiglia`, nel backup): persone di casa; scadenze (carta d'identità, patente, passaporto, bollo, assicurazione, revisione, ISEE, 730, contratti) con preavviso e avviso sulla bacheca (`famiglia.scadenza`, una volta al giorno); spese di casa con totale annuo/mensile e per categoria; manutenzioni con «ogni N mesi» e «Fatta oggi»; viaggi con controllo dei documenti (passaporto: deve valere 6 mesi dopo il rientro). Niente IA, niente online. Insieme di partenza scelto da me (Francesco può cambiarlo). Prova `e2e/famiglia.py` (porta 8915); `altro_hub.py` ora conta 43 voci.
- Non fatto: documenti scansionati allegati alle scadenze, spese da foto di bollette, promemoria in Telegram.

## v285 — Pianificazione: ore e piano di oggi (13/12)
- In Altro → Pianificazione due blocchi nuovi: «Quanto lavoro è, rispetto alle tue ore» (ore a settimana che hai, `ass_pia_cap`, 30 di base; durata stimata di un compito = ore registrate / compiti chiusi tra 15 e 240 min, altrimenti 60; avviso ⚠️ sulle settimane che superano le tue ore) e «Piano di oggi» (prima gli scaduti, poi quelli di oggi, poi per priorità della pratica, fino alle ore del giorno; il resto è «rimandabile»). `praticheTutte` ora espone anche `prio`. Prova `e2e/pianifica.py` estesa.
- Non fatto: dipendenze tra compiti, spostamento automatico delle date (sarebbe una proposta da approvare).

## v286 — Mappa: confini di tutta Italia e zona climatica (12/12, passata di chiusura)
- Il bot del territorio (`scripts/territorio.py`) ora scrive i confini dei Comuni di tutte le 20 regioni (un file per regione, circa 0,6 MB l'uno, non riscritti se il contenuto è uguale) e un indice con il rettangolo di ognuna. La mappa (strato 🧭) carica solo la regione che si vede e solo da zoom 9 in su.
- Zona climatica: il bot di `portali_mappe.py` ora legge davvero `zone.csv` del gist (colonne pr, z, gr-g, alt, comune): 8057 Comuni con zona, gradi giorno e quota (Caserta: zona C, 1013 gradi giorno, 68 m). Già mostrata nella scheda energia di `geo.js`.
- Prova `mappa_territorio.py` estesa: carica solo la regione visibile.
- Archiviate 4 prove obsolete in `replica/test/e2e/archivio_obsoleti/`.

## v287 — Passo successivo dopo l'approvazione (12/12, passata di chiusura)
- `Approvazioni.proponi({... dopo: {...}})`: la proposta può portare con sé il passo dopo, che nasce SOLO se la prima viene approvata (nella stessa pratica scelta). Rifiutata o non riuscita: non nasce niente.
- Incarichi: «Salva nella pratica» aggiunge da solo il compito «Da fare per primo: …» preso dalla sintesi (riga «COSA FARE PER PRIMO»), con l'avvertenza che nessuna persona l'ha ancora verificato.
- Prova nuova `passo_dopo.py` (porta 8916). Comando unico per tutte le prove: `replica/test/tutte.py`.

## v288 — Registri di azienda e personale (12/12, passata di chiusura)
- In «Registri del mestiere» due registri nuovi: 👷 Personale e formazione (visite mediche, corsi di sicurezza, preposto, antincendio… con scadenza) e 🏢 Scadenze dell'azienda (DURC, assicurazioni, SOA, revisioni, rinnovi). Le scadenze vicine compaiono in cima insieme a quelle di manutenzioni e garanzie; export CSV; tutto resta sul telefono, nessuna IA.
- Prova `registri.py` estesa.

## v289 — Radar: classi A/B/C/D, scheda tecnica, aggiornamenti dei componenti, Hugging Face più largo (12/12, passata di chiusura)
- `scripts/radar.py`: ogni voce ha una classe (A integrare, B adattare, C studiare, D scartare) calcolata dalle regole già esistenti, una scheda tecnica (licenza, dove gira, peso, cosa se ne prende) e il bot controlla l'ultima versione uscita dei componenti già dentro l'app (`usati`; mai aggiornamenti automatici). Hugging Face cerca anche dataset e Spaces, non solo modelli.
- Pannello Radar: filtri per classe, scheda tecnica sotto ogni voce, riquadro «Componenti già nell'app». Prova `radar_voti.py` estesa. Non verificabile dal container: le chiamate a Hugging Face e alle release di GitHub (rete bloccata), si vedono al primo giro di lunedì o lanciando il lavoro a mano.

## v290 — Wiki: sentenze che citano ogni norma (12/12, passata di chiusura)
- Nel Wiki della Biblioteca, aprendo una norma si vedono anche le sentenze del TAR e del Consiglio di Stato (da `data/sentenze.json`) che la citano nell'oggetto o nell'estratto, con il link. Se il file non si legge il Wiki funziona come prima. Prova `wiki.py` estesa (e riparata: apriva la Biblioteca con un tasto ora nascosto).

## v291 — Incarichi: ruoli cercatore e redattore (12/12, passata di chiusura)
- Ogni passo di un tecnico ha un ruolo: il «cercatore» trova sul web i fatti con le fonti (senza scrivere la bozza); il «redattore» scrive la bozza usando SOLO ciò che hanno trovato gli altri passi, senza web e senza fatti nuovi. Il ruolo lo propone l'IA nel piano, altrimenti si ricava dalle dipendenze. Si vede nella scheda del passo. Il controllore (IA diversa) resta su ogni passo. Prova `orchestra.py` estesa.

## v292 — 12/12/2026 — Firma qualificata (Cosmo v9, JSIGN3) e apertura partita IVA online
- Tre richieste «NUOVA COMPETENZA» dell'app. Le fonti (trasparenza.agid.gov.it, studiocommercialista.ai) NON sono leggibili dal container: date e dettagli vengono solo dalla richiesta e sono segnati «da verificare».
- Cosmo v9 (conforme fino al 31/12/2025) e JSIGN3 (fino al 29/06/2026) risultano già scaduti rispetto a oggi: lo strumento lo calcola sulla data del giorno.
- Nuovo: modelli «firmaqual» e «apriva» (modelli.js) con «Come si fa» (guide.js), strumenti «Firma qualificata: il dispositivo è ancora conforme?» e «Apertura partita IVA: modello e passi» (calcoli.js), istruzioni per l'assistente in NOVITA_OPERATIVE (digitale/privacy/commercialista… e perito…), temi già imparati in TEMI_IMPARATI.
- Per la partita IVA solo fatti generali (AA9/12 persone fisiche, AA7/10 società, 30 giorni, SPID/CIE/CNS); soglie del forfettario NON riportate.
- Prova: replica/test/e2e/competenze_v292.py (porta 8917).

## v293 — 12/12/2026 — Errore «Instance reference no longer exists»
- Il motore IA locale (web-llm) liberato durante un lavoro lasciava una promessa non gestita (x4 sulla v234). locale.js dimentica il motore vecchio e lo ricarica al prossimo uso; home.js non registra più questo errore.

## v294 — 12/12/2026 — Diario errori con stato
- Nessun errore viene più nascosto: ognuno resta finché lo cancelli (uno alla volta o «Svuota») e mostra «da correggere» o «corretto nella vN» (tabella CORREZIONI in home.js, da aggiornare a ogni correzione). Tolto il filtro della v293. Prova: home_widget.py.

## v295 — 12/12/2026 — Secondo cervello: ricerca con parole affini, Wiki Pratiche
- ricerca.js: gruppi di parole affini del mestiere (condono = sanatoria = accertamento di conformità), sentenze e norme del Wiki dentro «trova ovunque». wiki.js: vista Pratiche (norme citate nei fatti/note/compiti e documenti che ne parlano). Prova: secondo_cervello.py (8918). Embeddings veri non fatti (modello da scaricare, da provare sul telefono).

## v296 — 12/12/2026 — Regole finanza nell'ufficio H24 ad app chiusa
- Worker: finRegole/finCifre/finChiudi (regole fisse nel prompt, avvertenza scritta dal Worker, controllo cifre senza fonte o senza data) per studio dei settori, cervelli H24 e Telegram. PONTE_CODICE riallineato. Prova: studio_h24.mjs. Va controllato il workflow «Aggiorna il ponte».

## v297 — 12/12/2026 — Lettura a voce dei documenti della Biblioteca
- docs/lettura.js: tasto «🔊 Leggi» sui documenti; voce italiana del telefono (offline se installata), frasi brevi, pausa, frase e pagina avanti/indietro, velocità. I riservati solo con voce che gira sul telefono, altrimenti non legge e lo spiega. Prova: lettura_voce.py (8919) con voce finta. Voce Piper/sherpa non adottata (riga 9 resta da provare isolata).

## v298 — 12/12/2026 — Modelli senza filtri offline integrati (wllama)
- docs/vendor/wllama (wllama 4.0.0, MIT: llama.cpp in WebAssembly con WebGPU) + 3 modelli GGUF senza filtri nel catalogo dell'IA sul telefono (locale.js: preparaGguf, stessa presa di web-llm). Scarico solo con «Usa» (Q4_K_M scelto dal motore), cancellabili dal gestore IA, mai scelti dalla staffetta, avviso fisso scritto dall'app su ogni risposta (norme, importi e scadenze da verificare). Prova: senza_filtri.py (8920); gestore_ia.py aggiornato a 11 modelli. NON provato: download vero da Hugging Face (host bloccato dal container).

## v299 — 12/12/2026 — Voce migliore offline (Piper) per la lettura
- vendor/piper (vits-web 1.0.3 patchato + piper-wasm + onnxruntime-web 1.18, MIT) e docs/voce-piper.js: voce italiana Paola (circa 60 MB, da rhasspy/piper-voices su Hugging Face) scaricata solo col tasto «Scarica la voce migliore» nel lettore; poi offline. Frase per frase con la successiva preparata, ripiego automatico sulla voce del telefono se non parte; i riservati restano sul telefono (anche Piper gira in locale). Prova voce_piper.py (8921): fonetica italiana e wasm di onnxruntime provati davvero, voce sintetizzata finta. NON verificato: download delle voci da Hugging Face e qualità/velocità sul telefono.

## v300 — 12/12/2026 — Diagnosi delle funzioni (preparazione APK)
- docs/diagnosi.js: schermata Altro → Diagnosi delle funzioni: ambiente (browser, PWA, WebView, guscio APK), IA locale, wllama, voce e Piper, dettatura, microfono, fotocamera, archivio, notifiche, GPS, condivisione, offline; per ogni mancanza il ripiego. Rapporto copiabile. Prova diagnosi.py (8923); altro_hub 44 voci.

## v301 — 12/12/2026 — Ripristino del backup nell'APK (modo 2)
Il selettore file della WebView non si apriva nell'APK: tolto il filtro .zip, il campo ora copre il tasto, e nell'APK compare «Scegli il file (modo 2)» con il selettore nativo di Android (plugin FilePicker nel guscio). Prova backup.py ok.

## v302 — 12/12/2026 — APK: salvare i file, passaggio backup dal ponte
Nell'APK la WebView non scaricava i file blob e non apriva il selettore: nuovo nativo.js (ogni «scarica» passa dal foglio Condividi di Android con Filesystem+Share; plugin letti con registerPlugin), selettore nativo FilePicker (modo 2) e passaggio del backup PWA→APK senza selettori tramite il ponte (rotte bkput e /bk, pezzi da 18 MB, codice SA1|…, 1 ora). Prove: nativo_apk.py, worker/backup_ponte.mjs.

## v303 — 12/12/2026 — Ponte: il backup può essere mandato (CORS)
«Manda al ponte» falliva perché il browser, prima di inviare, chiede al ponte se ammette le intestazioni x-codice, x-n, x-tot e la risposta le escludeva: aggiunte alle ammesse. Il ponte si aggiorna col workflow. Prova backup_ponte.mjs con il controllo preventivo.

## v304 — 12/12/2026 — Chiavi IA nell'APK, cifrate
Il backup non contiene le chiavi IA (per scelta). Nuovo «Manda le chiavi (cifrate)» nel pannello del backup: pacchetto cifrato (PBKDF2+AES-GCM, parola d'ordine scelta da Francesco) con chiavi, indirizzo del ponte e password dell'ufficio, passa dal ponte con codice SK1|…; nell'altra app si incolla il codice, si scrive la stessa parola e «Prendi dal ponte». Prova chiavi_pacchetto.py.

## v305 — 12/12/2026 — APK: widget, notifiche locali, voce e archivio
Ondata 2 dell'APK: widget «Il tuo studio» (Java nel guscio, legge il riassunto scritto dalla Home, senza nomi di clienti), promemoria locali per le scadenze (un'ora prima se c'è l'ora, alle 8 altrimenti), archivio protetto richiesto da solo nell'APK, invito a scaricare Piper quando manca la voce del telefono, Diagnosi che riconosce le notifiche native. Prova nativo_apk.py.

## v306 — 12/12/2026 — APK: avviso nuovo APK, firma, Proteggi
Avviso «C'è un nuovo APK» in Home (controlla le Releases, numero del guscio = versionCode), workflow che firma con chiave fissa cifrata (segreto APK_PASSWORD) e pubblica l'APK firmato nella release «apk», «Proteggi» mostra sempre un esito (attesa massima 4 s, nell'APK i dati sono già nella memoria privata). Prova nativo_apk.py.

## v307 — 12/12/2026 — Tasto Leggi su tutti i documenti, Piper dal Gestore IA
Il tasto «Leggi» mancava sui documenti automatici della Biblioteca (norme, novità, sentenze): ora c'è su tutti. In Gestore IA (Altro → Strumenti IA) c'è il tasto per scaricare la voce migliore Piper. Prova lettura_invito.py.

## v308 — 12/12/2026 — Voce Piper proposta da subito, zoom consentito
Nell'APK senza voce italiana la lettura propone subito «Scarica la voce migliore» (Piper) con il tasto e riparte da sola a scarico finito; il pizzico per ingrandire ora è consentito (tolto il blocco dello zoom dal viewport). Prova lettura_invito.py.

## v309 — 12/12/2026 — APK: Condividi verso Super Agente
Nell'APK i file e i testi condivisi da altre app (WhatsApp, Gmail, Galleria, File…) arrivano in Super Agente: plugin nativo share-target + filtri nel manifest; i file vanno nella cache «condivisi» e si apre la schermata che li propone per la pratica giusta, come nella PWA. Prova nativo_apk.py.

## v310 — 12/12/2026 — Gemini Nano (Android) come modello sul telefono
Plugin nativo GeminiNano (ML Kit GenAI Prompt API / AICore) nel guscio: stato, scarica, genera; compare nel catalogo dei modelli solo se Android lo supporta, risposte brevi (contesto piccolo), Diagnosi lo riporta, nessun cambio di staffetta. Prova nativo_apk.py.

## v311 — 12/12/2026 — Nuovo APK sempre visibile, S Pen e DeX
Controllo del nuovo APK all'apertura e al ritorno nell'app (ogni 20 minuti al massimo, prima 6 ore nascondeva l'APK nuovo), tasto «Controlla se c'è un nuovo APK» in Gestore IA con versione nativa e link, riga nella Diagnosi; S Pen/DeX: palmo ignorato con la penna vicina, tratto con pressione nella firma, scorciatoie (/ Ctrl+K Alt+1-5 Esc), Home a due colonne su schermo largo. Prove nativo_apk.py, penna_dex.py.

## v312 — 12/12/2026 — Correzione versione di penna.js
penna.js aveva il numero di versione vecchio nell'indice: allineato.

## v313 — 12/12/2026 — Gemini Nano: errore leggibile
Il plugin racconta l'errore con la catena delle cause e il codice di AICore (prima «null»); la Diagnosi spiega che di solito manca o è spento Google AICore. Nuovo guscio.

## v314 — 12/12/2026 — Diagnosi: Gemini Nano non esposto
Se AICore risponde con un errore interno (NullPointerException) la Diagnosi lo spiega come «non esposto alle app di terzi su questo telefono», senza allarmi; il ripiego resta.

## v315 — 12/12/2026 — Pannello Aspetto (stile Good Lock)
Altro → Impostazioni → Aspetto: testo e densità separati per Home, Notizie, Studio, Cerca e Altro, angoli più o meno tondi, barra in basso senza scritte o compatta, tasto Ripristina il predefinito. Prova aspetto.py.

## v316 — 12/12/2026 — Riquadri della Home a misura tua
Pressione lunga su un riquadro della Home: Compatto / Normale / Largo, Sposta su/giù, Nascondi; «Ordine automatico» e il ripristino di Aspetto riportano tutto al predefinito. Prova home_riquadri.py.

## v317 — 12/12/2026 — Aspetto: colori per area e profili
Nel pannello Aspetto: un colore diverso per ogni area (Home, Notizie, Studio, Cerca, Altro) oltre al tema, profili di aspetto (Lavoro, Cantiere, Sera) e «Il mio» da salvare. Prova aspetto.py.

## v318 — 12/12/2026 — APK: scorciatoie, pannello rapido, widget di tre misure
Guscio: scorciatoie sull'icona (Chiedi a un tecnico, Nuovo cliente, Scanner), tasto «Chiedi a un tecnico» per il pannello rapido di Android, widget Il tuo studio in tre misure (piccolo, normale, largo), collegamenti superagente://vai/… letti dall'app (chiedi, scanner, accoglienza, aspetto, diagnosi). Prova nativo_apk.py.

## v319 — 12/12/2026 — Aspetto: griglia dello Studio
In Aspetto: tasti dello Studio per riga (2-5) e dimensione (piccoli, normali, grandi); il ripristino riporta tutto. Prova aspetto.py.

## v320 — 12/12/2026 — Gestore risorse IA e ricerca per significato
Gestore IA: «Dove va lo spazio» (documenti, mappe e voci, modelli) e tasto per togliere la voce Piper; ricerca ovunque: 16 nuovi gruppi di parole affini (cambio d'uso = mutamento di destinazione, antincendio = CPI, ecc.). Prove gestore_ia, ricerca.

## v321 — 12/12/2026 — Aspetto: carattere a scelta
Aspetto: scelta del carattere (Normale, Tondo, Con grazie, Tecnico); il ripristino lo toglie. Prova: aspetto.py.

## v322 — 12/12/2026 — Home: tasti rapidi a scelta
Home: «Scegli i tasti» nel riquadro Scorciatoie (accendi/spegni, chiave home_sc), ripristino anche da Aspetto. Prova: home_scorciatoie.py.

## v323 — 12/12/2026 — Misure nel sopralluogo e PDF del rapporto
Sopralluogo: «3,40 per 2,80» diventa 9,52 m² con totale per stanza; Rapporto di zona: Stampa o salva PDF diretto.

## v324 — 12/12/2026 — Centro di comando e schede nuove
Home: Centro di comando (pannello scuro con numeri, Adesso, azioni rapide; riquadro «comando», nascondibile in Personalizza). Schede Notizie/Pratiche con barra colore spessa e angoli larghi; Aspetto → Stile classico le riporta come prima. Prove: home_*, aspetto.

## v325 — 12/12/2026 — Legami tra norme
Norme: negli articoli aperti, tasti «Richiama:» per articoli e atti citati (D.P.R., D.Lgs., legge), avviano la ricerca. Prova: norme.py.

## v326 — 12/12/2026 — Studio e pratica con le schede nuove
Studio, Rubrica e scheda pratica: schede con barra colore, angoli larghi, titoli più forti (spenti da Stile classico).

## v327 — 12/12/2026 — Dipendenze tra compiti
Piano di oggi: un compito con «(dopo: …)» aspetta che l'altro sia chiuso. Prova: pianifica.py.

## v328 — 12/12/2026 — Schede degli atti senza testo
Norme: scheda «Atti senza testo» con riassunto breve, link ufficiale Normattiva e avviso «verifica sul testo» per DM 1444/1968, DM 37/2008, D.Lgs. 192/2005, 28/2011, L. 241/1990 (fonti ufficiali non leggibili dal container).

## v329 — 12/12/2026 — assistenti.js più leggero
Dati dei tecnici (FIGURE, FONTI, PERSONE, EXTRA_RUOLO) spostati in docs/figure.js; assistenti.js 135 righe in meno. 15 prove di Studio, profili, tecnici passano.

## v330 — 12/12/2026 — assistenti.js ancora più leggero
Elenco dei software dei tecnici (SOFTWARE) spostato in docs/figure.js. Prove di Studio e profili passano.

## v331 — 12/12/2026 — Registro dell'auto
Registri del mestiere: Auto (rifornimenti, tagliandi, bollo, assicurazione, revisione) con consumo medio l/100 km e costo al km; scadenze nell'agenda dei registri. Prova: registri.py.

## v332 — 12/12/2026 — Backup cifrato e difesa dai testi trappola
Backup: parola d'ordine facoltativa (.sacif, AES-GCM, PBKDF2). Difesa: frasi nascoste nelle pagine web e in «Leggi pagina» tolte prima dell'IA, con avviso all'IA; registrato nel diario. Prove: backup.py, difesa.py.

## v333 — 12/12/2026 — Foto pulita e prova datata
Verifiche: scheda «Foto e prove» (toglie GPS, data e modello dalle foto; prova datata con Internet Archive); le fonti web portano «letta il» con la data. Prova: verifiche_osint.py.

## v334 — 12/12/2026 — Spostamento date con approvazione
Pianificazione: tasto «Proponi di spostare le date scadute»: crea una richiesta per pratica in «Da approvare»; solo dopo il tuo ok i compiti scaduti passano a tra 3 giorni. Prova: pianifica.py.

## v335 — 12/12/2026 — Risposte a scheda fissa
Gestore IA: interruttore «Risposte a scheda fissa» (breve, norma, rischi, prossimo passo, non verificato) per la chat con le IA gratuite. Prova: gestore_ia.py.

## v336 — 12/12/2026 — Notizie sullo stesso tema
Home: sotto le notizie, «N notizie sullo stesso tema» (significato con il modello Abbinamenti se scaricato, altrimenti parole del titolo). Prova: significato.py.

## v337 — 12/12/2026 — assistenti.js: altri dati in figure.js
Tabelle dei campi (cliente, immobile, tecnico), stati e sezioni spostate in docs/figure.js.

## v338 — 12/12/2026 — Personalizza tutto
Aspetto diventa «Personalizza tutto»: dimensione icone, ordine e visibilità delle voci della barra in basso e delle aree di Altro, profilo Sera automatico dopo le 19; sempre con Ripristina. Prova: aspetto.py.

## v339 — 12/12/2026 — Personalizza tutto: moduli alla Good Lock
Aspetto: spessore icone, barra isola/attaccata, bordi sicuri, modalità una mano, modalità automatiche per fascia oraria, sfondo sfumato o foto, contrasto alto, niente animazioni, tasti rapidi per riga. Prova: aspetto.py.

## v340 — 12/12/2026 — Modalità modifica dei blocchi
Aspetto → Sposta e ridimensiona i blocchi: in Notizie, Cerca e Studio si sceglie un blocco e si sposta, ingrandisce, rimpicciolisce o nasconde; si salva e si ripristina per schermata. Prova: modifica.py.

## v341 — 12/12/2026 — Moduli alla Good Lock e Cestino
Aspetto: velocità animazioni, colore barra, indicatore di rete, maniglie ai bordi, copia/incolla impostazioni (SAI1). Nuovo Cestino delle pratiche (30 giorni) in Altro. Recon dei moduli in replica/recon-goodlock.md. Prove: aspetto, cestino, altro_hub.

## v342 — 12/12/2026 — Monitor del telefono
Altro → Strumenti IA → Monitor del telefono: batteria, memoria, spazio e rete con cronologia a 7 giorni, nota sulla temperatura, pulizia dei documenti doppi della Biblioteca. Prove: monitor.py, altro_hub.py.

## v343 — 12/12/2026 — Monitor nativo nell'APK
v343: plugin nativo Monitor (batteria con temperatura, caldo, RAM, spazio, tempo d'uso per app, registro notifiche) con permessi concessi dall'utente; monitor.js lo usa dentro l'APK; nuovo APK necessario.

## v344 — 12/12/2026 — Regole da app Android
v344: comportamento da app Android (niente selezione/menu del tasto lungo fuori da campi, chat, documenti; pizzico solo mappa/3D/documenti; overscroll spento; interruttore in Personalizza tutto), debug WebView spento (nuovo APK), Radar con Gitea, versione web nel Monitor, valutazione Riepilogo 2.0 in replica/valutazione-riepilogo-2.md.

## v345 — 12/12/2026 — Pressione lunga e Personalizza qui
v345: menu a pressione lunga (azioni dell'elemento + Personalizza elemento con regole salvate e ripristino singolo, durata regolabile, vibrazione), pannello «Personalizza qui» con anteprima dal vivo e Applica/Annulla/Ripristina (tasto in alto), la chat si seleziona dal menu.

## v346 — 12/12/2026 — AMOLED, trasparenza, Focus
v346: nero puro (AMOLED), trasparenza delle schede, profilo Focus nella Home, KPI Regole attive; ondata 1 del piano Super Agente OS.

## v347 — 12/12/2026 — Centro notifiche
v347: Centro notifiche (stato e prova per canale, orari silenziosi), ntfy spento di serie e riattivabile, riepilogo mattutino Telegram con le notizie, avvisi dell'app come notifiche locali, Worker con tgprova e Telegram muto di notte.

## v348 — 12/12/2026 — Workspace e gesti
v348: workspace tuoi nella Home, gesti/effetti/badge/colonne Altro ispirati a Nova Launcher (rifatti da zero).

## v349 — 12/12/2026 — Catena regole, stile a parole, gesti icone
v349: catena QUANDO-SE-ALLORA, Descrivi il tuo stile (parole chiave e IA con valori limitati), gesto e badge per singola icona della Home.

## v350 — 12/12/2026 — Uscita vera e nomi che restano
v350: «Sì, chiudi» e secondo Indietro chiudono l'app (exitApp), rinomina elementi stabile (chiave da attributo, applicata subito, nomi profili Home salvati a parte), prova rinomina_uscita.

## v351 — 12/12/2026 — Le mie schermate, banner APK, area sicura, design system
v351: schermate.js (schermate personali con IA), banner APK sincronizzato all'avvio, area sicura --sat, campi di testo senza maniglia, design system vetro/token.

## v352 — 12/12/2026 — Gesti e badge su ogni voce
v352: gesti su/giù/sinistra/destra e badge su ogni icona e voce; azioni verso schermate e profili.

## v353 — 12/12/2026 — Pannelli a schede, popup e conferme
v353: stile a schede per i pannelli di Altro, popup.js (conferme, fogli, avvisi), confirm() sostituita, tabelle scorrevoli, correzioni Gestore IA.

## v354 — 12/12/2026 — Liste di scelte, Home rifinita, titolo in alto
v354: scelte.js (segmenti/a capo/foglio con ricerca), Home: contatori leggibili, Adesso raggruppato con Fatto/Rinvia, menu layout; titolo sempre visibile; test aggiornati.

## v355 — 12/12/2026 — Icone tue, layout, pannelli e proporzioni
v355: icone-mie.js, layout.js, pannello Personalizza rifatto, scala di Fibonacci, intestazione corretta.

## v356 — 12/12/2026 — Ecosistema: registro funzioni, aggancio alla Home, Collegati
v356: funzioni.js (registro unico, ricerca, aggancio, suggerite), collegati.js, riquadri Home nuovi, regole di integrazione in CLAUDE.md.

## v357 — 12/12/2026 — Home a widget e correzioni grafiche
Home come ecosistema: profili Ufficio/Cantiere/Casa già popolati (con funzioni agganciate), «＋ Aggiungi» con galleria e anteprime (riquadri e funzioni di Altro), modo Modifica (su/giù, togli con Annulla), scheda per riquadro (misura, forma, colore, nome, Ripristina), riquadro Casa e famiglia (docs/widget.js, test home_widget_edit). Correzioni dagli screen: barra categorie di Cerca di nuovo a 4 colonne centrate (non più rimpicciolita da Scelte), titolo del menu a pressione senza parole incollate, Personalizza come foglio in basso con l'elemento sempre visibile, fogli Stile icone/Layout con titolo e sottotitolo su righe separate e barra Applica con spazio sotto, chip dei profili in griglia centrata.

## v358 — 12/12/2026 — Funzioni ovunque, caratteri, attività IA
Tasto «Funzioni» (qui-funzioni.js) in alto in OGNI schermata: elenco con ricerca di tutte le funzioni (agganciate, per questa schermata, suggerite, per area) senza passare da Altro. Carattere: nuovi Futuristico/Geometrico/Pulito (font di sistema, nessun download), peso dei titoli, numeri tecnici (tabulari), in Aspetto con anteprima dal vivo e Ripristina. Nuovo riquadro Home «Cosa fanno le IA» (domande alle IA e ultime azioni dal registro). Test funzioni_ovunque.

## v359 — 12/12/2026 — Niente lampi grafici e avvisi allineati
Pannello «Avvisi e agenti» riscritto secondo le notifiche decise (app per scadenze e agenda, Telegram per urgenti e riepilogo, silenzio 22-7, ntfy spento e riattivabile) con tasto al Centro notifiche; via le istruzioni ntfy e le icone nel testo. Micro-lag: le righe di scelte (Scelte) diventano segmenti nello stesso fotogramma (prima dopo 120 ms), le schede non rifanno l'animazione d'ingresso a ogni ridisegno, transizioni dei tasti più brevi, icone personalizzate applicate dopo 40 ms invece di 200. Test nessun_lampo.

## v360 — 12/12/2026 — Collegati con Biblioteca e Wiki, aree di lavoro, recenti
Collegati: documenti della Biblioteca e Wiki (dove è citata la norma). Tasto Funzioni: gruppo «Usate di recente». Layout salvati ricordano funzioni agganciate e forma/colore riquadri (aree di lavoro).

## v361 — 12/12/2026 — Niente doppioni e prova di tutte le impostazioni
Regola «niente doppioni»: in «Aggiungi un componente» (Le mie schermate) ciò che è già aggiunto sparisce dalle scelte e torna se lo togli; non si aggiunge due volte; i doppioni già salvati (schermate, riquadri Home, funzioni agganciate, liste di Aspetto) si puliscono da soli. Galleria «＋ Aggiungi»: «Da aggiungere» e «Nella tua Home» separati. Aggancio funzioni: già agganciate in un gruppo a parte. Prove niente_doppioni e impostazioni_tutte (173 controlli di Aspetto + Notifiche: nessun errore, persistenti, Ripristina).

## v362 — 12/12/2026 — Trascinamento diretto con pressione lunga
Tieni premuto e trascina per spostare: riquadri della Home, tessere delle funzioni agganciate, barra in basso, aree di Altro, blocchi piccoli di Notizie/Cerca/Studio (trascina.js). Copia sollevata, linea di destinazione, scorrimento ai bordi, avviso «Spostato» con Annulla. Fermo = menu a pressione; gesto rapido = scorrimento normale. Si spegne da Aspetto. Prova trascina.

## v363 — 12/12/2026 — Comandi per usare l'app dalla barra
azioni-app.js: «profilo casa», «carattere futuristico», «testo più grande», «aggiungi/togli il riquadro X», «aggancia X alla home» con Annulla; senza IA, punto di aggancio AzioniApp.modello per FunctionGemma. Prove comandi_app e impostazioni_tutte (Aspetto, Notifiche, Stile icone, Layout).

## v364 — 12/12/2026 — Pila intelligente e azioni in ogni schermata
Riquadro «Pila intelligente» (più riquadri in uno, si scorre di lato, parte da quello adatto all'ora, ciò che è nella pila non si ripete). Striscia di funzioni utili sotto il titolo di Notizie, Cerca e Studio (più le usate di recente, + «Tutte»). Fix: i riquadri non presenti nell'ordine automatico ora risultano davvero «da aggiungere». Prova pila.

## v365 — 12/12/2026 — Grafica ondata 3 (stati vuoti, intestazioni, schede)
Stati vuoti con vetro e bordo tratteggiato, intestazioni di sezione, schede di Notizie e Cerca con vetro e ombra uniformi.

## v366 — 12/12/2026 — Niente si elimina davvero: scheda Tolti
v366: regola «niente si elimina davvero». Tutto ciò che togli o nascondi (riquadri, funzioni staccate, suggerimenti, elementi nascosti a pressione lunga, voci della barra, aree di Altro, blocchi, schermate eliminate, scorciatoie spente) resta in «＋ Aggiungi → Tolti» con «Rimetti» e «Rimetti tutto» (docs/nascosti.js). I riquadri tolti non compaiono due volte tra le scelte. Suggerimenti con ✕ e Annulla. Prova tolti.py.

## v367 — 12/12/2026 — Lo spostamento col dito si salva
v367: correzione del trascinamento sul telefono. Causa 1: Android manda «pointercancel» appena il dito si muove e questo annullava lo spostamento (ora si continua con i tocchi e si salva al rilascio). Causa 2: cambiando profilo (Ufficio/Cantiere/Casa) l'ordine dei riquadri tornava a quello predefinito (ora ogni profilo ricorda il suo, home_w_<profilo>; riscegliere lo stesso profilo non azzera). Prova trascina_salva.py con tocco vero (CDP), ricarico, cambio schermata e profilo.

## v368 — 12/12/2026 — Studio dei professionisti tutto automatico
v368: «Da imparare» è automatico. Un giro unico (studiaTutto) ogni mezz'ora a app aperta e dopo 40 s dall'avvio: studia le novità e poi tutti gli argomenti in coda finché non resta niente (prima ne faceva 6 e quelli senza risposta restavano per sempre). Gli argomenti non confermati dal web dopo 2 tentativi o scartati vanno in Archivio con il motivo e si rimettono (anche da Tolti). Gli strumenti nuovi proposti dallo studio arrivano in «Da approvare». «Studia adesso» e «Prepara la richiesta» sono facoltativi (a tendina), con messaggio di esito visibile e riepilogo dell'ultimo giro. «Cosa hanno imparato» con data, tecnico e fonte. Prova studio_automatico.py.

## v369 — 12/12/2026 — Indietro unico come la Home Samsung
v369: tasto Indietro con regola unica. Ogni Indietro chiude prima ciò che sta più in alto (popup, menu a pressione, galleria widget, fogli icone/layout/schermate/personalizza, modalità modifica, pannelli), poi risale la pila delle schermate visitate (Altro → Studio → Indietro torna ad Altro → Home), poi dalla Home «Vuoi chiudere l'app?». docs/indietro.js + navPila in app.js. Prova indietro.py (da Altro, da popup, da area, da modifica, pila lunga senza giri).

## v370 — 12/12/2026 — Menu centrati, intestazione, niente lampi
v370: regola unica di presentazione. Menu a pressione con intestazione «Stai modificando · <nome>» e azioni a riquadro; menu, sottomenu e popup/fogli si aprono centrati (mai laterali). Lampo bianco→blu: tolte le transizioni di colore/sfondo su chip, pulsanti, barra, card e body (restano solo i movimenti), e anche su elementi con colore/zoom dalla pressione lunga. Regole scritte in CLAUDE.md. Prova popup_centrati.py.

## v371 — 12/12/2026 — Motore IA a tre modalità, dock senza scroll, larghezze, tasto barra
v371: nuovo motore IA (docs/motore.js): tasto in alto 🌐 Internet / 📱 Locale / 🔓 Senza restrizioni, ricordato per area (chat, Notizie, Cerca, Home, Studio, Altro); i modelli locali scaricati sono tutti attivabili insieme (interruttore Attivo, Preferito, Aggiorna, Prova, Togli) e l'app sceglie per compito (Locale.sceltaPerCompito); Gestore IA con catalogo in tre gruppi + Dove uso cosa. Ripiego su Internet sempre dichiarato; lavori automatici restano Internet con verifica web. Dock: niente scorrimento durante il trascinamento (S.fisso). Modifica blocchi: chiavi stabili (chiaveLista). Barra dei pannelli a tutta larghezza (.sk-top), righe profilo centrate in Home, tocco sul tasto della sezione corrente = torna all'inizio (radiceTab). Prova modifica.py aggiornata (classe sc-nasc di scelte.js).

## v372 — 12/12/2026 — Modelli locali non spariscono più, rientro senza lampi
v372: BUG GRAVE corretto: sw.js cancellava a ogni aggiornamento tutte le cache non in elenco, comprese webllm/* dove stanno i modelli IA locali; ora si cancellano solo le cache delle versioni vecchie (v<numero>). All'avvio si chiede persist() e si controlla che i modelli segnati scaricati (loc_ver_*) ci siano: se mancano lo dice (toast, loc_mancanti) senza riscaricare. Micro-lag dopo modifica schermate: Modifica.applica ora sincrona (osservatore, vaiTab, click) invece di 60/200 ms dopo il disegno. Prove: sw_cache_modelli.py, rientro_senza_lampo.py.

## v373 — 12/12/2026 — Centro unico chiavi e IA, fonti proposte a misura
v373: Gestore IA come centro unico: suggerimenti automatici (chiavi mancanti o sola una, quota oltre l'80%, modelli spariti, nessun modello attivo, IA lente), barra consumo e tasto Chiave per ogni IA su Internet, Prova tutte le IA, ordine d'uso spiegato. Check completo: suite 166 prove, biblioteca e idee_ecc aggiornate (conferma con popup, ntfy spento), scheda_sintesi_gate archiviata (UI cambiata). Errore grafico: le Fonti proposte dal bot uscivano dallo schermo (584px), ora a colonna.

## v374 — 12/12/2026 — Chiavi e IA allineate tra Gestore e pannello chiavi
v374: IAInternet è l'unica fonte dello stato delle IA con chiave (stessi nomi, ordine e parole del pannello: Attiva / Attiva senza chiave / Manca la chiave). SambaNova (tolta da v197) non compare più. OmniRoute ora ha sempre la sua scheda nel pannello chiavi (prima spariva senza indirizzo). Il tasto Chiave porta alla scheda di quella IA, evidenziata (IAVaiAChiave). Spiegato che il pallino colore è solo il segno di riconoscimento. Prova gestore_ia: tutte le IA, con chiave presente e assente.

## v375 — 12/12/2026 — Avvio più leggero (niente libreria IA locale all'avvio)
v375: segnalazione «l'app si blocca spesso» (Samsung): dalla v372 all'avvio si caricava la libreria web-llm per controllare i modelli: ora si guarda solo la memoria dei modelli (caches.has) senza caricare librerie, dopo 20 s. Pannelli e prove invariati.

## v376 — 12/12/2026 — Blocchi: ricerche IA 17 volte più leggere, regole di prestazione
v376: l'app si bloccava. Misure (CPU 4x più lenta, 60 pratiche, 6000 notizie): ogni richiesta all'IA rifaceva la ricerca su tutte le notizie con prompt lunghi (5,2 s di lavoro in 110 s, ora 0,3 s): parole() con memoria, ricerca limitata a 30 parole. ui.js: osservatore su tutta la pagina smorzato (922 ms -> 36 ms in uso). Timer in background mai a pagina nascosta; abbinamento col modello locale ogni 5 minuti e solo se i dati cambiano. Prova prestazioni.py + regole in CLAUDE.md.

## v377 — 12/12/2026 — Registro dei blocchi, Modalità leggera, ricerca ancora più leggera
v377: nuovo prestazioni.js: registro dei blocchi lunghi con il file/funzione che li causa (long-animation-frame) visibile nel Monitor con «Copia il registro»; Modalità leggera (sospende solo i lavori automatici, nessuna funzione tolta, interruttore nel Monitor). cerca(): parole tenute sull'oggetto notizia, cache 30000, massimo 18 parole. Misure con CPU 4x e dati simulati: v365 14,4 s di blocchi in 60 s (max 1,5 s), ora 2,7 s (max 0,4 s). Prova prestazioni.py estesa.

## v378 — 12/12/2026 — Modelli locali: un solo modello in memoria, tempo limite, gara con Internet, Ferma
v378: modelli locali: si libera la memoria dopo 10 minuti senza uso (i file restano); tempo limite 60 s (150 s per i senza filtri) e passa al successivo dichiarando chi è stato saltato; modalità Locale: se il telefono non risponde in 15 s parte Internet e vince chi arriva prima (dichiarato); ■ Ferma interrompe anche la generazione locale; vettori di significato a pezzi da 4 con pausa (non bloccano lo schermo); Monitor mostra i modelli in memoria e la RAM stimata. Prova gara_locale.py.

## v379 — 12/12/2026 — Scelta sicura: modalità leggera accesa e nessun modello locale attivo di partenza
v379: per sicurezza (blocchi anche di One UI): Modalità leggera ACCESA di partenza (si spegne dal Monitor), nessun modello locale attivo finché non li accendi tu uno alla volta (migrazione una tantum), rifiuto di caricare un modello troppo grande per la RAM del telefono, Significato non carica il modello a modalità leggera. Nessuna funzione tolta.

## v380 — 12/12/2026 — Chat riservata: il modello si ricarica da solo; via le avvertenze finanza
Errore «Model not loaded» (motore scaricato dalla memoria): riconosciuto, si ricarica e riprova una volta; messaggio in italiano semplice. Tolte le avvertenze fisse OCF/KID (app, Telegram, Worker); restano fonti e verifica web.

## v381 — 12/12/2026 — Interruttore Modifica ON/OFF, profili Ufficio e Casa, barra in alto curata
Nuovo interruttore in alto (docs/modo-modifica.js): OFF = schermate statiche; ON = Aggiungi, Modifica, trascinamento, menu a pressione e profili di fabbrica nascosti. Di base solo Ufficio e Casa. Conferma prima di eliminare una schermata. Icone in alto piu piccole e uniformi (44px di tocco). Prova modo_modifica.py.

## v382 — 12/12/2026 — Conferma popup su ogni cancellazione
docs/conferma-elimina.js: un intercettatore unico apre «Eliminare?» con Annulla su 48 tasti che eliminano (pratiche, clienti, documenti, chiavi, modelli, registri, schermate, diario...), senza doppie domande dove gia c'era. Prova conferma_elimina.py.

## v383 — 12/12/2026 — Meno blocchi: Biblioteca a pezzi, icone solo sui nodi nuovi
biblioteca.js: letture a pagine con pausa, indice costruito a fette da 12 ms in una sola corsa, pezzi di un documento letti per chiave; collegati.js non costruisce l'indice da solo. icone-mie.js: solo nodi nuovi, a fette da 8 ms, niente a pagina nascosta o senza icone tue. app.js: ricarico automatico dati ogni 15 min (30 in Modalita leggera). Prova prestazioni_biblioteca.py (4000 pezzi).

## v384 — 12/12/2026 — Chat sempre riprese, una sola regola per l'IA
Sorvegliante chat (ogni 30 s, 6 min fermi = stop, Riprova), Motore.modo unica fonte con Riservato=Locale ed evento ia-cambiata (Studio, Gestore, tasto), fix test d'ingresso che chiedeva Eliminare, prove pila/rinomina/studio_h24 aggiornate, nuova ia_unica.py.

## v385 — 12/12/2026 — Correzione nome doppio nel sorvegliante chat
Nella v384 la nuova funzione sorveglia() copriva quella esistente (ESLint no-redeclare): rinominata sorvegliaChat.

## v386 — 12/12/2026 — Giro da utente e piano di prova
Nuova prova giro_utente.py (tocchi veri, 412 px), replica/test-plan.md e replica/bugs.md.

## v387 — 12/12/2026 — Studio più leggero all'apertura; registro blocchi con versione
competenzeDaNotizie memorizzato; parole delle notizie scaldate a fette da 8 ms (le non pronte contano 0 per qualche secondo); il registro blocchi ora mostra versione app e script/stile-layout.

## v388 — 12/12/2026 — IA gestita in un punto solo: Gestore IA con «Dove si cambia cosa»
Tolti dallo Studio il secondo elenco dei modelli del telefono, la staffetta e l'interruttore riservato: ora stanno solo nel Gestore IA, con spiegazione e tasti per saltare a chiavi, modalità e modelli. Lo Studio rimanda al Gestore. Prova ia_unica estesa.

## v389 — 12/12/2026 — Messaggi di saldo/quota mai più scambiati per risposte
Filtro RX_ERRIA su tutte le risposte OpenAI-compatibili (app e Worker): saldo, crediti, quota, top up = errore, il fornitore si salta e parte il successivo. Pollinations: saldo insufficiente salta tutto il fornitore fino a domani, tolti gli alias openai (a pagamento), stato «saldo insufficiente» nel Gestore. Prova errore_camuffato.py.

## v390 — 12/12/2026 — Radar npm e MCP, prove allineate
v390: Radar con npm e registro MCP; prova home_widget allineata al Gestore IA, il tasto IA sul telefono della Home apre il Gestore; controllo completo 220/222 (la seconda è un limite di tempo sotto sforzo, da sola passa); elenco aggiornato.

## v391 — 12/12/2026 — Badge sull'icona e schermo acceso
v391: piattaforma.js: numero scadenze sull'icona e schermo acceso durante dettatura/registrazione; prova piattaforma.py; elenco con la consultazione delle liste Awesome/MCP.

## v392 (17/12) — Vocali che continuano a schermo bloccato, fine senza «crac»
- La voce Gemini ora passa da un elemento audio vero (`uscitaAudio`/`avviaMedia`, con controlli sul blocco schermo via mediaSession): a schermo bloccato non va più in pausa (`controllaUscita`). La voce del telefono (speechSynthesis) resta in pausa se lo schermo si blocca: il sistema non permette altro.
- Fine dell'audio: dissolvenza di 0,12 s + 0,25 s di silenzio (`pulisciAudio`) e stop morbido (`stopMorbido`) per pausa/salto.
- Non provato sul telefono vero (nel container non c'è). Controlli: sintassi, controlli_base.

## v393 — 17/12/2026 — Modelli del telefono: perché non rispondono ora si vede
v393: segnalazione di Francesco: né i modelli locali né quelli senza restrizioni rispondono, anche con la rete. Controllato: librerie e motore (wllama, web-llm) si caricano e un mini-modello GGUF risponde (normale e a flusso) anche passando da `Locale.generaModo`; il rapporto Diagnosi del telefono dà tutto OK e «3 scaricati». Cause trovate: (1) i modelli senza filtri chiedevano a Hugging Face l'elenco dei file anche se già scaricati: senza rete non partivano; ora `preparaGguf` li carica dalla memoria dell'app (`cacheManager`) e va online solo se mancano; (2) `genera` richiedeva la scheda grafica anche per i modelli senza filtri (girano sul processore); (3) `generaModo` buttava via ogni errore: la chat diceva solo «nessun modello pronto». Ora l'errore vero di ogni modello (`SALTATI`, `window._locMotivi`) compare nella nota sotto la risposta. Causa vera sul telefono ancora da confermare con quel messaggio (sospetto: tempo limite di 150 s sul processore senza thread). Prove: motore_ia, gara_locale, calendario_modelli, gestore_ia, diagnosi, guardia_web.

## v394 — 18/12/2026 — Errore «abort» senza rete: ora dice perché il modello del telefono non ha risposto
v394: segnalazione di Francesco: con Internet partono subito le IA online, senza rete errore «abort». Causa: se il modello locale falliva e poi anche Internet falliva (senza rete), l errore mostrato era solo quello di Internet e il motivo del modello locale andava perso. Ora `rispondi` aggiunge al messaggio d errore il motivo di `window._locMotivi`. Resta da capire con quale modalità del tasto Motore IA (🌐/📱/🔓) lo provava (di base è Internet: i modelli locali partono solo con 📱 o 🔓). Prove: controlli_base.

## v395 — 18/12/2026 — «Errore abort» dei modelli senza filtri: meno memoria
v395: «errore abort» = il motore WebAssembly (wllama) si ferma da solo, di solito per memoria finita (nel telefono non c è multi-thread e il contesto era 4096). Ora contesto 2048 e n_batch 256; se il motore si ferma si ricrea con 1024; se si ferma mentre risponde, il motore si butta e si ricarica una volta; se non parte l errore dice «motore fermato (memoria del telefono?)». Causa vera sul telefono non confermabile dal container (ipotesi). Prove: motore_ia, gara_locale, gestore_ia, diagnosi, controlli_base, guardia_web.

## v396 — 18/12/2026 — Modelli senza filtri: niente più ripetizioni
v396: Francesco ha provato SmolLM2 1.7B senza filtri offline: ora risponde (niente più abort) ma scrive la stessa parola all infinito. Causa probabile: con contesto 2048 il testo + 900 parole di risposta superavano lo spazio e il modello perdeva l inizio; in più nessuna penalità sulle ripetizioni. Ora contesto 3072 (poi 2048, 1024 se la memoria non basta), il testo in ingresso si accorcia in base al contesto realmente ottenuto (`CTX_GGUF`), risposta max 600 parole per i senza filtri, `repeat_penalty` 1.15. Se ripete ancora, il limite è il modello da 1,7 miliardi: provare Gemma 2 2B senza filtri. Prove: motore_ia, gara_locale, gestore_ia, diagnosi.

## v397 — 18/12/2026 — Note interne e verbali di riunione
Nuova voce in Altro → Pratiche e clienti: «Note e verbali». Note interne per pratica con etichette (da richiamare, manca la firma, attendo il cliente, urgente), segnate come fatte o tolte (restano in Tolti). Verbale di riunione: le decisioni entrano tra i fatti della pratica e ogni riga «chi fa cosa» diventa un compito. Chiavi: ass_note_int, ass_verbali. Prova e2e/pratica_note.py. Controlli fatti: prove automatiche (conferma_elimina, funzioni, tolti, niente_doppioni, ricette, indietro) ed ESLint; revisione separata con aiutante non fatta per risparmiare token.

## v398 — 18/12/2026 — Mappa: fonti e file (GPX, KML, GeoJSON, CSV, WMS, WFS)
Nella mappa nuovo chip «Fonti e file»: importa tracciati e punti da GPX/KML/GeoJSON/CSV, esporta ciò che c'è sulla mappa, gestore di fonti WMS/WFS (incolli l'indirizzo, scegli gli strati, tocchi una forma per area e perimetro). Preset catasto Agenzia delle Entrate da provare sul telefono. File e fonti tolti restano in Tolti. Chiavi: map_imp, map_fonti. Prova e2e/mappa_gis.py. Controlli fatti: prove automatiche (13 della mappa, conferma_elimina, tolti, offline) ed ESLint; revisione separata con aiutante non fatta per risparmiare token.

## v399 — 18/12/2026 — Percorsi su strada e aree raggiungibili (OpenRouteService)
Nel Giro sopralluoghi nuovo tasto «Calcola su strada qui»: ordina le tappe con i tempi di guida veri, disegna il percorso e dice chilometri e durata. Nel pannello Fonti e file: chiave gratuita OpenRouteService (ass_orskey) e aree raggiungibili in 15/30/60 minuti. Prova e2e/mappa_gis.py (servizio finto; trovato e corretto un errore nell'ordinamento). Controlli fatti: prove della mappa, conferma_elimina ed ESLint; revisione separata con aiutante non fatta per risparmiare token.

## v400 — 18/12/2026 — Word, Excel, PowerPoint e RTF letti nella Biblioteca + chiave percorsi con link diretti
Lettore proprio di Word, Excel, PowerPoint, OpenDocument, RTF ed EPUB nella Biblioteca con scheda automatica (titolo, ente, data); nel pannello Fonti e file della mappa passaggi, link diretti per creare la chiave OpenRouteService e tasto Prova la chiave. Revisione separata saltata per risparmiare richieste.

## v401 — 18/12/2026 — Nuovi tecnici, scheda di ogni risposta, guasti delle IA, appunti veloci
Tre nuovi tecnici (controllore delle prove, coordinatore dei tempi, revisore computi e disegni); scheda Come è nata questa risposta; il Worker ricorda le IA che hanno dato errore e le lascia riposare 3 minuti; consumi per tecnico e per pratica; Appunti veloci fissabili. Il Worker cambia: PONTE_CODICE aggiornato. Revisione separata saltata per risparmiare richieste.

## v402 — 18/12/2026 — Accessibilità e casi limite
Controllo accessibilità con axe-core: nomi ai campi dei pannelli nuovi, settori come gruppo, contrasto dei testi piccoli; prova dei casi limite (testi lunghi con emoji, doppio tocco, tastiera, due schede); prova altro_hub aggiornata a 50 righe. Revisione separata saltata per risparmiare richieste.

## v403 — 18/12/2026 — Apri su Word ed Excel nella Biblioteca mostra il testo
Dalla prova sul telefono: il tasto Apri su un file Excel/Word dava errore perché il visore sa solo PDF e foto. Ora mostra il testo letto pagina per pagina. Revisione separata saltata.

## v404 — 18/12/2026 — Excel e Word si aprono come tabella e documento
Lettore leggero: Excel a tabella con un tasto per foglio, Word con titoli, grassetto, elenchi e tabelle. Scelta di Francesco al posto di LibreOffice nel browser. Revisione separata saltata.

## v405 — 18/12/2026 — Apri su Excel e Word funziona dalla Biblioteca
Causa vera: il nome del documento non ha estensione e il lettore non riconosceva il file. Ora usa il nome del file originale. Prova che clicca davvero Apri. Revisione separata saltata.

## v406 — 18/12/2026 — Percorsi su strada: nuovo indirizzo del servizio
OpenRouteService è passato a api.heigit.org: l'app prova il nuovo indirizzo e poi il vecchio e ricorda quello che funziona. Revisione separata saltata.

## v407 — 18/12/2026 — Catasto dell'Agenzia delle Entrate letto dal ponte
Se un servizio WMS/WFS non si lascia leggere dal browser l'app passa dal ponte Cloudflare; il Worker ammette il catasto dell'Agenzia delle Entrate. PONTE_CODICE aggiornato. Revisione separata saltata.

## v408 — 18/12/2026 — Mappa a strumenti: barra in basso, strati a gruppi, trasparenza e reset
Prima tappa del restyling della mappa: barra in basso, foglio Strati centrato con gruppi, interruttori, trasparenza, numero particella a parte, Resetta la mappa, foglio Attrezzi con le fonti. I vecchi tasti restano nascosti e si torna a prima dal foglio Attrezzi. Revisione separata saltata.

## v409 — 18/12/2026 — Mappa: striscia di icone stile fotocamera
Fila di icone tonde sopra la mappa: tocco accende e spegne lo strato, pressione lunga apre le impostazioni, stellina per scegliere quali stanno in fila. Idea di Francesco. Revisione separata saltata.

## v410 — 18/12/2026 — Mappa tappa 2: bussola, unità, coordinate, condividi, terreno
Nuovo mappa-attrezzi.js: bussola, unità di misura con unità locale, coordinate (decimali/gradi/UTM), condividi la misura, mappa Terreno e nomi sulla foto aerea; strati Acque e Strade; tasti da 44 px. Prova mappa_attrezzi.py. Revisione separata saltata per risparmiare richieste.

## v411 — 18/12/2026 — Mappa: tasto per tornare alla vista a strumenti
Dopo la vista classica ora c'è il tasto per tornare agli strumenti senza riavviare. Prova mappa_interruttori.py (12 interruttori on/off). Revisione separata saltata.

## v412 — 18/12/2026 — Mappa: grafica pannello tecnico
Bozza C scelta da Francesco: tema scuro verde acido per la mappa, barra coordinate e UTM dal vivo, fogli e interruttori nello stesso stile. Prove mappa verdi. Revisione separata saltata.

## v413 — 18/12/2026 — Mappa: Com'era si spegne davvero
Gli strumenti di Com'era restavano dopo lo spegnimento: l'attributo hidden era annullato dal CSS. Regola #mappa-sheet [hidden]. Prova mappa_interruttori.py estesa. Revisione separata saltata.

## v414 — 18/12/2026 — Mappa: gesti, tocco lungo, tema giorno/notte, guida
Nuovo mappa-gesti.js: tocco lungo a scelta, scheda a tre altezze, giorno/notte, vibrazione, guida Come si usa; ricerca con coordinate e volo morbido. Prova mappa_gesti.py. Revisione separata saltata.

## v415 — 18/12/2026 — La mia mappa: barra, riquadri, profili, colore, luoghi
Nuovo mappa-mia.js: barra in basso a scelta, icone rapide in alto/lati, riquadri dati, colore, tasti grandi con Applica/Annulla/Ripristina; profili di mappa; luoghi preferiti; Tolti. Prova mappa_mia.py. Revisione separata saltata.

## v416 — 18/12/2026 — Mappa: raggio, direzione, sole, nota vocale, traccia GPS
Nuovo mappa-strumenti.js con 5 strumenti; fix: conferme popup sopra ai fogli della mappa. Prova mappa_strumenti.py. Revisione separata saltata.

## v417 — 18/12/2026 — Catasto e geometra nella mappa
Nuovo mappa-catasto.js: Disegna (Draw/Modify/Snap di OpenLayers), coordinate da geometra con proj4 (Gauss-Boaga, UTM ETRF89/ED50, MGRS), scarico particelle dell'area da WFS (GeoJSON/KML/CSV), riferimento catastale in chiaro, Portami lì (anche tocco lungo). Prova mappa_catasto.py. Revisione separata saltata.

## v418 — 18/12/2026 — Pronto per partire e Ascolta il punto
Nuovo pronto.js: controllo offline (app, mappe, IA, voce, Biblioteca, backup, spazio) con «Prepara l'app»; «Ascolta il punto» legge la pratica con la voce del telefono. Prova pronto.py, altro_hub a 51 righe. Revisione separata saltata.

## v419 — 18/12/2026 — Sicurezza: testi trappola, permessi dei tecnici, audit librerie
Difesa dai testi trappola estesa a Biblioteca e Worker; permessi per singolo tecnico nel Registro (colleghi, lavoro da solo, bozze); audit settimanale delle librerie (scripts/audit_librerie.py + workflow) con esito nel Registro. Prove permessi_difesa.py, difesa_ponte.mjs. Revisione separata saltata.

## v420 — 18/12/2026 — Tetto di spazio IA e assistenti.js più leggero
Tetto di spazio per i modelli IA (Gestore IA, Locale.controllaTetto, prova tetto_spazio.py); il codice del ponte (150 kB) esce da assistenti.js in ponte-codice.js e si carica solo al tasto «copia il codice»; controlli_base aggiornato. Suite completa 240/240. Revisione separata saltata.

## v421 — 18/12/2026 — Ora legale verificata, barra sicura, assistenti.js più leggero
Prova ora_legale.mjs; la barra universale non esegue cancellare/inviare/pagare (azioni_barra.py); prova controllo_invio.py riscritta; novita-operative.js fuori da assistenti.js. Prove mirate 27/27. Revisione separata saltata.

## v422 — 18/12/2026 — Fogli non più tagliati a destra
v422: corretta l'impaginazione dei fogli (Radar dei repo, Fonti e file della mappa e le altre righe .bib-r): le righe vanno a capo e il foglio non si allarga più oltre lo schermo. Nuova prova fogli_larghezza.py. Revisione separata non fatta (solo stile).

## v423 — 18/12/2026 — Ufficio H24 non torna più rosso da solo
v423: l'Ufficio sempre acceso tornava rosso: il Worker ora segna subito il battito del Cron orario e un passo guasto non salta più il giro; l'app misura lo stato quando l'ha guardato e lo rilegge dal ponte aprendo la scheda. PONTE_CODICE rigenerato. Prova battito_ufficio.mjs. Revisione separata non fatta.

## v424 — 18/12/2026 — Tutto in italiano: errori, IA e anteprime
v424: verifica completa della lingua. Nuovo italiano.js: errori di browser e servizi (rete, limiti, chiavi, timeout) mostrati in italiano in tutta l'app; regola «rispondi solo in italiano, traduci le fonti» a tutte le IA (anche nel Worker); anteprime in inglese non mostrate; errori delle sentinelle in italiano. PONTE_CODICE rigenerato. Prova tutto_italiano.py; suite completa 246/246. Revisione separata non fatta.

## v425 — 18/12/2026 — Librerie aggiornate: PDF.js, voce e IA sul telefono
v425: PDF.js 6.5 (modulo, via import; la falla vecchia non c'è più), ONNX Runtime 1.31 per la voce Piper (solo WebAssembly), wllama 4.1. Nuova prova librerie_nuove.py (PDF vero letto, modello ONNX eseguito). Prove sui PDF, voce, Biblioteca, modelli locali verdi. Revisione separata non fatta.

## v426 — 18/12/2026 — Grafica per S25 Ultra e Copia tutte le repo
v426: note e caselle non si spezzano più (Incarichi e altri pannelli); i layout griglia, magazine e colonne non escono più dallo schermo a 412 px; Radar con pulsante unico «Copia tutte le repo per Claude» (max 40, con i filtri). Nuove prove layout_s25.py e radar_copia_tutte.py; suite 249/250 (prestazioni_biblioteca ballerina, uguale prima). Revisione separata non fatta.

## v427 — 18/12/2026 — Radar come uno store
Radar con 4 sezioni (Da scoprire, In valutazione, Inseriti, Scartati), niente doppioni, scarti con motivo e ripescaggio a regole, registro dei repo inseriti (docs/registro-repo.json letto anche dal bot), aggiornamenti disponibili con avviso di sicurezza e «Copia aggiornamenti per Claude», scartati anche in «Tolti». Prova radar_store.py. Revisione separata saltata.

## v428 — 18/12/2026 — Radar a vetrina e registro automatico
Radar rifatto come negozio di app (riquadri, ricerca, schede, finestra di dettaglio), registro dei repo con scartate/valutate/inserite/in arrivo letto dall'app, giro del bot giornaliero con «nuovo» = ultimi 7 giorni, repo scartati insieme a Claude. Prove adeguate. Revisione separata saltata.

## v429 — 18/12/2026 — Misura sul PDF
Nuova funzione Misura sul PDF (Altro → Documenti): scala, lunghezze, aree, conteggi sul dito, misure salvate, copia per il computo, togli con conferma e Tolti. Radar: Misura sul PDF da in arrivo a inserita. Prova misura_pdf.py. Revisione separata saltata.

## v430 — 18/12/2026 — Radar: archiso e archimap scartati
Registro dei repo aggiornato con archiso e archimap (scartati, server o computer). Revisione separata saltata.

## v431 — 18/12/2026 — assistenti.js più leggero: modelli e computo
Staccati in ass-modelli.js i modelli guidati e il computo (analisi, offerte, SAL). Nulla cambia per l'utente. Prova ass_pezzi.py e 15 prove vicine verdi. Senza revisione-separata (spostamento meccanico controllato da ESLint).

## v432 — 18/12/2026 — Misure del PDF dirette nel computo + zoom col pizzico
Misura sul PDF: tasto Manda al computo (scegli la pratica) e zoom con due dita. Prova misura_pdf.py. Senza revisione-separata (piccola modifica provata).

## v433 — 18/12/2026 — Catalogo gratuito: Requesty usa solo modelli a prezzo zero
Requesty (app e Worker) usa solo modelli a prezzo zero dall'elenco ufficiale, con ripiego sul modello fisso gratuito. Prova catalogo_gratis.mjs. Senza revisione-separata.

## v434 — 18/12/2026 — Timbro «verificato il…» sulle fonti e bollettino delle sentinelle
Timbro con data sulle fonti web (chat e Vantaggi) e bollettino settimanale nelle Sentinelle; Wayback e foto GPS già presenti dalla v333. Prova bollettino_fonti.py. Senza revisione-separata.

## v435 — 18/12/2026 — Nuova chat che parte con la riunione
Studio: tasto Nuova chat in riunione (crea la pratica e avvia subito la riunione dei colleghi). Prova nuova_riunione.py. Senza revisione-separata.

## v436 — 18/12/2026 — assistenti.js più leggero: voce e lettore
Staccati in ass-voce.js il lettore a voce e la voce dell'Assistente. Nulla cambia per l'utente. Prove della voce e della chat verdi. Senza revisione-separata (spostamento meccanico controllato da ESLint).

## v437 — 18/12/2026 — assistenti.js più leggero: Telegram
Staccato in ass-telegram.js il Telegram dello studio. Nulla cambia per l'utente. Prove Telegram e ufficio verdi. Senza revisione-separata (spostamento meccanico controllato da ESLint).

## v438 — 18/12/2026 — Correzione nome tasto riunione + prova completa
Il tasto della nuova riunione cambia nome (la prova delle conferme lo scambiava per un tasto che elimina). Prova completa 252/255: restano due instabili già note.

## v439 — 18/12/2026 — Radar: 40 repo valutati
Registro aggiornato: 30 scartati con motivo e 10 valutati in attesa del via di Francesco. Nulla integrato.

## v440 — 18/12/2026 — Dettatura nativa Android (nuovo APK)
Dettatura nativa nell'APK tramite plugin Capgo, con SpeechRecognition di ripiego per tutta l'app. Prova dettatura_nativa.py con plugin finto. Senza revisione-separata.

## v441 — 18/12/2026 — PDF impaginati con PDFKit (preventivi, computo, documenti)
Tasto PDF accanto a Word: documenti, computo e preventivi con carta intestata e numero di pagina (PDFKit, MIT, caricato solo quando serve). Prova pdf_impaginato.py. Senza revisione-separata.

## v442 — 18/12/2026 — Nuove IA gratuite: CLōD e Vaaya (dagli elenchi)
Letti i due elenchi di IA gratuite: aggiunte CLōD e Vaaya (senza carta, con chiave) in app e Worker; le altre scartate per carta, telefono o documento. Prove catalogo e Worker verdi. Senza revisione-separata.

## v443 — 18/12/2026 — Schema in PDF nitido (svg-to-pdfkit) e voci tenute d'occhio
Disegni vettoriali nei PDF con svg-to-pdfkit; schema dei locali in PDF nitido; forme scartata, fragments da provare solo se serve. Prova pdf_impaginato.py. Senza revisione-separata.

## v444 — 18/12/2026 — assistenti.js più leggero: colloquio, IA di riserva, parcella e norme
Staccati ass-colloquio.js, ass-riserve.js e ass-parcella-norme.js. Nulla cambia per l'utente. Prove mirate verdi; prova completa a fine lavoro. Senza revisione-separata (spostamento meccanico controllato da ESLint).

## v445 — 18/12/2026 — guardia del web legge anche i pezzi staccati
La prova guardia_web.py cercava le funzioni solo in assistenti.js: ora legge anche i pezzi ass-*.js. La verifica sul web resta obbligatoria in tutti i lavori automatici (era un falso rosso della v444). Senza revisione-separata.

## v446 — 18/12/2026 — assistenti.js più leggero: buongiorno, amico di fiducia, studio quotidiano
Staccati ass-buongiorno.js e ass-studio-giorno.js. Nulla cambia per l'utente. Prove mirate verdi. Senza revisione-separata (spostamento meccanico controllato da ESLint e guardia web).

## v447 — 18/12/2026 — assistenti.js più leggero: faldone e chiamata alle IA
Staccati ass-faldone.js e ass-competenze.js (compresa la chiamata a Gemini). Nulla cambia per l'utente. Prove mirate verdi. Senza revisione-separata (spostamento meccanico controllato da ESLint e guardia web).

## v448 — 18/12/2026 — assistenti.js più leggero: cervelli, bacheca, compensi, cache
Staccati ass-cache-orari.js, ass-bacheca.js, ass-cervelli.js e ass-pratica-calcoli.js. Nulla cambia per l'utente. Corretto l'ordine di lettura di correggiDettatura. Prove mirate verdi (bacheca_verifiche già rossa prima, per un tasto vecchio). Senza revisione-separata (spostamento meccanico controllato da ESLint e guardia web).

## v449 — 18/12/2026 — assistenti.js più leggero: barra della chat e cervelli; corretti elenchi fissi
Staccati ass-barra-chat.js e ass-cervelli2.js. Corretto un difetto dei pezzi precedenti: alcuni elenchi fissi passavano come funzioni e rompevano l'invio in chat; ora si leggono al momento dell'uso. Prove mirate verdi. Senza revisione-separata (spostamento meccanico controllato da ESLint e guardia web).

## v450 — 18/12/2026 — assistenti.js ridotto al nucleo: ufficio H24, controlli, cervello
Staccati ass-ufficio-h24, ass-prezzario, ass-controlli, ass-istruzioni-frasi, ass-cervello-pallini. assistenti.js da 7054 a 1524 righe. Prova completa 257/257 verde. Senza revisione-separata (spostamento meccanico controllato da prove, ESLint e guardia web).

## v451 — 18/12/2026 — registro: prova di fragments per gli IFC pesanti
Aggiornato il registro del Radar con la prova isolata di @thatopen/fragments (IFC convertito, tempi e peso). Nessun cambio al codice dell'app.

## v452 — 18/12/2026 — Salute app: errore segnalato solo se si ripete
Il controllo «Salute app» segnala un errore solo se si ripete in almeno 2 aperture su 3: un intoppo passeggero di GitHub Pages durante la pubblicazione (come l'avviso creaAttrezzi della v449, non riproducibile) non manda più notifiche. Errori veri e ripetuti restano segnalati. Senza revisione-separata.

## v453 — 18/12/2026 — mappa: profili chiari e particella che si deseleziona
Profili di mappa: si vede quale è attivo, dopo la scelta si può tornare subito a prima, voci «Torna a com'era prima» e «Mappa predefinita», riquadro Profilo in La mia mappa. Indietro e ✕ tolgono anche la particella evidenziata. Prove mappa_mia, mappa_pannello, mappa_gesti, mappa_ui verdi. Senza revisione-separata.

## v454 — 18/12/2026 — mappa: cambio profilo nel tocco lungo
Il tocco lungo sulla mappa ha la scelta «Profilo di mappa» con il nome del profilo attivo, da cui si cambia o si torna a prima (scelta di Francesco). Prove mappa_gesti, mappa_mia, mappa_ui verdi. Senza revisione-separata.

## v455 — 18/12/2026 — mappa: catasto più leggero e cono di direzione
Mappa a risoluzione massima 1,5× (catasto di un quarto dei punti), connessione anticipata all'Agenzia delle Entrate, avviso di caricamento/errore del catasto, cono di direzione dalla bussola accanto a «Dove sono». Prove mappa_gps, mappa, mappa_ui verdi. Senza revisione-separata.

## v456 — 18/12/2026 — mappa: cono di direzione acceso e spento dagli Strati
Interruttore «Cono di direzione» sempre presente negli Strati (gruppo Dove sono), ricordato tra le aperture. Prove mappa_gps e mappa_ui verdi. Senza revisione-separata.

## v457 — 20/12/2026 — «Guarda questa schermata» (idea da Joyride)
Valutato fundotinc/joyride (MIT, app Android sperimentale: schermo e microfono vanno a OpenAI, serve account ChatGPT): non si installa né si collega, si prende l'idea. Nuovo `docs/guarda.js`: tasto rotondo su ogni schermata (si spegne dal pannello); tocco = legge il TESTO della schermata o del pannello aperto, tutti i dati personali diventano segnaposto PRIMA dell'invio (`window.assMascheraTutto` in ass-barra-chat.js: maschera di sempre + ogni cliente della rubrica, parole del nome, CF, telefono, email, indirizzi degli immobili); se la maschera non c'è NON parte niente; «Cosa viene inviato» mostra il testo coperto; risposta dalle IA di `assRispondi` (ordine di sempre, mai Gemini per prima). Pressione lunga = parla subito (Whisper se scelto, altrimenti dettatura del telefono), «Ho finito», risponde e legge a voce. Riga in Altro → Strumenti IA («data-guarda», domanda libera + «Guarda la schermata di prima»). Non legge mappe, foto e disegni (lo dice). Chiavi localStorage nuove: `guarda_fab`, `guarda_voce`. Registro Radar: voce «joyride» (parziale). Prove: e2e/guarda.py (maschera, domanda, voce, pressione lunga, Altro), altro_hub (53 righe), funzioni, indietro, popup, prestazioni, conferma_elimina, radar_store, guardia_web, controlli_base, ESLint.
Controlli fatti: prove guarda, altro_hub, funzioni, funzioni_ovunque, indietro, popup, prestazioni, conferma_elimina, radar_store, guardia_web, controlli_base, ESLint: verdi. Revisore separato: 3 da correggere (modalità riservata ignorata → ora passa `chatD`, risponde solo l'IA del telefono; rubrica vecchia in memoria → `assMascheraTutto` rilegge da localStorage; nomi accentati/fissi/vie/chiavi lunghe → maschera Unicode, fissi, «Via …», chiavi da 32+ caratteri) tutti corretti e provati. Dubbio osservatore su body: solo attributo data-tab, leggerissimo, lasciato.

## v458 — 20/12/2026 — il tecnico dell'occhio ascolta e parla davvero
Francesco ha provato la v457: la risposta a voce non partiva e «si staccava subito». Cause trovate leggendo il codice (non riproducibili senza il telefono, stessa cosa che fa il lettore dell'app): la voce metteva in coda tutte le frasi insieme subito dopo un `cancel()` (su Android la prima frase si perde) e senza guardia né messaggio se non partiva; il microfono in modalità continua su Android si chiude da solo e l'errore spariva senza dire niente; e la voce partiva solo dopo la pressione lunga. Ora: UN TOCCO sull'occhio accende/spegne il tecnico (occhio arancione = acceso): ti ascolta, guarda la schermata di quel momento (testo coperto), risponde PARLANDO una frase alla volta (come ass-voce.js, con guardie e pausa dopo lo stop), poi ti riascolta da solo; si spegne con un secondo tocco, dicendo «basta», dopo 3 silenzi o se la pagina si nasconde. Se la voce o il microfono non partono lo scrive nella striscia sopra il tasto (`#gd-bolla`). PRESSIONE LUNGA = pannello (domanda scritta, cosa viene inviato, impostazioni). Modalità riservata rispettata. Prova e2e/guarda.py riscritta (voce e microfono finti: risposta letta per intero, riascolto, «basta», voce muta → messaggio, silenzi, riservato). Senza revisione-separata (correzione piccola dello stesso modulo, già rivisto in v457).

## v459 — 20/12/2026 — il tecnico usa l'app al posto di Francesco (`docs/guarda-mani.js`)
Scelta di Francesco (20/12): con l'occhio acceso si può dire «scendi», «vai in Studio», «accendi l'interruttore X», «metti il carattere grande», «apri Calcoli»… e il tecnico lo fa. Prima regole semplici senza IA (scendi/sali/fondo/cima/indietro/vai in una scheda/annulla + `AzioniApp.prova` già esistente), poi l'IA riceve l'elenco numerato dei controlli che si vedono (etichette e opzioni coperte dalla maschera PRIMA di tagliarle; niente password/file/date) e risponde con `{parla, azioni}`; può solo scegliere numeri di quell'elenco (max 4 azioni; il testo della schermata è «dati», mai ordini). Cose delicate (cancellare, inviare, firmare, pagare, condividere/aprire WhatsApp-mail-telefono, riservato/chiavi/password/sincronizzazione/notifiche, tasti con la sola icona, ogni «imposta» dentro Studio/pratica, tutti gli attributi di `ConfermaElimina.ELIMINA`): il tecnico chiede «sì o no» a voce e NON tocca; col «sì» tocca e se l'app apre la sua conferma («Eliminare?») la legge e aspetta un secondo «sì» (mai saltata); «no» chiude la conferma dell'app. «Sì» vale solo se la frase intera è un sì (≤3 parole, niente «ma/no/non»), scade dopo 20 s e si azzera a spegnimento/accensione. Prima di ogni tocco si ricontrolla che il tasto sia ancora lo stesso (etichetta) e in cima (non coperto); dopo un tocco/vai/apri/indietro la catena si ferma («dimmi il passo dopo»). Collegamenti fuori dall'app rifiutati. Registro `guarda_registro` (ultime 60 cose, nel pannello «Cosa ha fatto il tecnico» con «Annulla l'ultima cosa»; anche a voce «annulla»: interruttori, menu, scorrimento, scheda). Interruttore «Il tecnico può usare l'app al posto mio» (`guarda_mani`, acceso di base). Striscia `#gd-bolla` senza tocco. Prova nuova e2e/guarda_mani.py (scorri, scheda, annulla, interruttore, menu, nome cliente coperto, delicato: no/sì/«sì ma no»/«ok scendi»/due sì, link esterno, numero inventato, domanda semplice, registro, mani spente).
Controlli fatti: guarda, guarda_mani, funzioni, indietro, prestazioni, popup, conferma_elimina, altro_hub, azioni_barra, impostazioni_tutte verdi; ESLint e controlli_base ok. Revisore separato (sicurezza): «sì» troppo largo, conferma sopravvissuta allo spegnimento, numeri dopo il cambio schermata, elenco dei delicati incompleto (tasti con sola icona, invia/firma esentati dal NO), valori dei menu e etichette tagliate prima di mascherare, segnaposto scritti nei campi, popup in ritardo/con campo, password: corretti tutti. Restano accettati: impostazioni sensibili ora tutte con conferma a voce; annulla di interruttori rifà il tocco solo se l'elemento c'è ancora.

## v460 — 22/12/2026 — controllo completo dell'app
Francesco: «facciamo un controllo completo, se qualche repo è stato aggiornato, e correggiamo se c'è qualche errore».
- **Voce e motori offline**: dalla v425 le librerie erano nuove ma il telefono teneva le vecchie copie nella stessa cartella (cache senza scadenza). Ora `LIBRERIE` in `docs/sw.js` dice la versione di ogni cartella e `rinnovaLibrerie()` butta la copia vecchia. REGOLA: aggiornando una libreria dentro la sua cartella si cambia anche lì il numero (oppure si usa una cartella nuova).
- **Excel**: SheetJS 0.18.5 (2 falle alte note) → 0.20.3 dal sito ufficiale. **Lettore delle scansioni**: Tesseract 7.0.0 in `vendor/ocr-7.0.0`.
- **Politica**: la Camera ha sospeso i dati aperti (riapertura annunciata entro il 25/1/2027). Governo letto da governo.it; votazioni, proposte e capigruppo restano fermi al 6/12 e l'app lo dice; niente più decine di tentativi a vuoto.
- **Sentinelle**: albi nelle tabelle dei moduli, indirizzi nuovi, e se un albo non si legge si seguono le novità della home del Comune («dalla home») con due basi separate: un albo fermo per un giro non fa perdere atti. I blocchi anti-robot non si aggirano.
- **Robot**: i salvataggi riprovano 5 volte e se falliscono lo dicono (prima un salvataggio perso restava verde, o rosso al primo scontro); azioni di GitHub aggiornate (Node 20 e CodeQL v3 in scadenza).
- **APK**: lettore di file 9.0.0 (facoltativo reinstallare).
- Prove nuove: `replica/test/fonti_ferme_bot.py`, `e2e/librerie_rinnovo.py`.
- Controlli fatti: tutta la serie di prove (184 sul codice di partenza, 82 rifatte sul nuovo) senza rosse; revisione separata (2 errori trovati e corretti: nome del Presidente, atti persi dopo un guasto).

## v461 — 25/12/2026 — catasto senza internet e «Dividi la particella»
Scelta di Francesco («A e B») dopo i 16 repo di mappe. Nessuna libreria nuova, nessun codice copiato.
- **Catasto senza internet** (`docs/mappa-catasto-tel.js`, `window.CatastoTel`): «Zona senza internet» salva anche i confini delle particelle dei Comuni della zona (da `docs/data/catasto`, 104 Comuni). Senza rete, o se il servizio dell'Agenzia è fermo o più lento di 12 s, `disegnaTelefono` in mappa.js le disegna dal telefono e il tocco le riconosce. Solo particelle: niente fabbricati, acque e strade. Le zone già salvate si completano da sole aprendo la mappa con la rete.
- **Dividi la particella** (`docs/mappa-dividi.js`, `window.MappaDividi`): linea con due tocchi (aggancio agli spigoli), superfici A e B in diretta, «stacca X m²», ±1 m, ±1°, 90°, metà, superficie della visura; schema nel Faldone, da mandare o tra i disegni. Indicativo, non è un frazionamento. Avviso se dentro la particella ce n'è un'altra (i dati hanno solo il contorno esterno).
- Corretto un difetto già presente: «Carico il catasto…» restava fisso perché `icone.js` toglie la clessidra dal testo. REGOLA: mai cercare un'emoji dentro `textContent`.
- Chiavi: `mappa_cat_tel` (solo sul telefono, si ricostruisce); in `mappa_off_zone` i campi `com`, `man`, `tr`. Cache `catasto-telefono`.
- Prova nuova: `e2e/mappa_dividi_offline.py`.
- Controlli fatti: tutte le prove della mappa, offline, pronto, funzioni, indietro, prestazioni, popup, conferma_elimina, modo_modifica, tutto_italiano, fogli_larghezza, guardie e controlli_base verdi; ESLint ok. Revisione separata: 2 da correggere (con rete debole una zona risultava completa senza catasto; avviso «Carico…» fisso) e 7 dubbi, tutti sistemati. Non provato sul telefono vero né col servizio vero dell'Agenzia (bloccato dal container).
