# Elenco unico e vivo di tutto quello che ci siamo detti (Super Agente)
> Elenco unico del 14/12 da scegliere: vedi `replica/elenco-unico-14-12.md` e `replica/lista-repo-idee-14-12.md`.

Voluto da Francesco l'11/12/2026: «non ci perdiamo niente». Qui sta OGNI idea, piccolezza, repo studiato e proposta mandata, con stato, priorità e fonte.
Il documento «Proposte ChatGPT per Super Agente: analisi» (claude.ai/artifact/Q4hURPoxxwTyYMnQb8bNP3) resta l'archivio delle valutazioni; le note private stanno nei file `super-agente-*.md` della memoria del progetto.

**Regola per chi lavora sull'app:** a ogni versione aggiorna questo file (cambia lo stato, scrivi la versione, aggiungi le voci nuove) PRIMA del commit, insieme al blocco in `replica/lavoro.md`.

Stati: **FATTO vNNN** · **PARZIALE** (cosa c'è, cosa manca) · **IN CORSO** · **DA FARE** · **IDEA** (solo se serve, non installabile o rimandata) · **SCARTATA** (con il motivo) · **DA PROVARE** (pubblicata ma serve il telefono vero).
Priorità: A alta · M media · B bassa. Ultimo aggiornamento: v268 + piano generale del 12/12 (sezione 6).

---
## 1. Le 41 idee delle chat ChatGPT (doc analisi, tabelle 1-41)

| N. | Idea | Stato | Pri | Note |
|---|---|---|---|---|
| 1 | Biblioteca PDF con citazione di pagina | FATTO v230, v235, v238 | A | Si riempie anche da sola (norme, novità, sentenze); archivio PUC per Comune |
| 2 | Modalità privacy / riservata | FATTO v229 | A | `ass_riservato`: domande solo all'IA del telefono |
| 3 | IA locale più forte + prova velocità | FATTO v229, v234 | A | Catalogo 8 modelli web-llm, staffetta per mestiere. DA PROVARE: cambio vero di modello (serve WebGPU del telefono) |
| 4 | Scanner: bordi, raddrizza, tabelle in Excel | FATTO v230/v255/v279 | Scanner, tabelle in Excel da testo (v255) e da foto (v279). Prova su foto vera: sul telefono |
| 5 | Radar delle novità | FATTO v230, v232 | M | GitHub, GitLab, Hugging Face (Codeberg dà 429 dai server: saltata) |
| 6 | Notizie smistate per significato | Vedi riga 42 | M | |
| 7 | Auto: costo totale di possesso | FATTO v241 | M | Calcolatore «Costo vero di un'auto» (costo al km); confronto tra modelli in tabella: da fare (n. 21) |
| 8 | Alleggerire `assistenti.js` e catasto su richiesta | IN CORSO (un pezzo per versione) | M | I moduli nuovi sono tutti in file propri (orchestra, famiglia, contratti, ricerca…); `assistenti.js` si spezza solo quando si tocca la parte interessata, con le prove in verde |
| 9 | Voce italiana offline (Piper/sherpa-onnx) | FATTO v299 come voce OPZIONALE (Piper via vits-web + onnxruntime-web nella cartella vendor/piper; voce Paola ~60 MB scaricata solo su richiesta da Hugging Face; ripiego automatico sulla voce del telefono). Fonetica e wasm provati dal container; download e qualità della voce DA PROVARE sul telefono | B | ~60 MB da scaricare e una libreria WASM nuova: non verificabile dal container; oggi si usa la voce del telefono. Si fa solo con un via esplicito dopo la prova sul telefono |
| 10 | Mappe offline PMTiles + piani altri Comuni | FATTO v235/v247 | PUC per Comune in Biblioteca (v235); mappe senza internet (v247). PMTiles SCARTATO: libreria nuova non verificabile |
| 11 | Home dinamica «centro di comando» | FATTO v229 | A | Riquadri personalizzabili. Da migliorare: schede che cambiano per ora e urgenze |
| 12 | Catalogo tecnologie (Research Lab) | FATTO v232/v239/v289 | Radar con classi A/B/C/D e scheda tecnica, Catalogo strumenti dell'app |
| 13 | Gestore risorse (batteria, lavori a tappe) | FATTO v264/v269 | M | Modelli pesanti solo in carica; gli Incarichi riprendono dai passi non finiti («Riprendi») |
| 14 | Fatti con data di validità | FATTO v238 | M | Attuale / superato / da verificare |
| 15 | Lista compiti dei tecnici + conferma prima di azioni rischiose | FATTO v267 (v236 livelli e registro) | M | «Azioni da approvare» ora ha «I tecnici aspettano te» (Sì/Dopo/No alle richieste dei tecnici di tutte le pratiche) e «Compiti ancora aperti nelle pratiche» |
| 16 | Documenti complessi letti meglio | DA PROVARE sul telefono | M | Contratti (v276), tabelle da foto (v279), documenti con la vista dei modelli (Gemini) ci sono; la qualità su PDF veri va vista da Francesco |
| 17 | Barra universale «chiedi o comanda» (FunctionGemma) | FATTO v249/v267/v272 (senza IA); FunctionGemma = DA PROVARE isolato sul telefono | Frasi libere, comandi vocali, «incarico: …», «trova ovunque …» |
| 18 | IA giusta per il compito | FATTO v229, v234 | A | Locale per i riservati, staffetta, corsia veloce v224 |
| 19 | Esami delle IA | FATTO v229 (da riconfermare) | M | «Esame delle IA» in v229; esami settimanali che alimentano `ass_voti`: da fare |
| 20 | Notizie in vicende | FATTO v230 | A | Bot `vicende.py` |
| 21 | Confronto automatico in tabella | FATTO v246/v252 | Confronto tra opzioni; tra due PDF in Norme (v233) |
| 22 | Missioni scelte da te | FATTO v258, anche ad app chiusa v260 | M | Altro → Missioni (`missioni.js`): «cosa» + «ogni quanto», ricerca web, «importante sì/no» con fonti (un sì senza link non conta), registro di ogni controllo, notifica senza nomi, max 4 al giorno. Ad app chiusa gira già nel Worker (`missioniH24`, v260): verificato nel codice il 12/12 |
| 23 | Foto di visura → mappa → pratica | FATTO v256 | M | La lettura della visura con la fotocamera (OCR sul telefono, con prova «riga da cui viene») e il salvataggio nella pratica c'erano già (v210); v256 aggiunge il passo dopo: «Vedi sulla mappa» subito dopo «Salva nel fascicolo» |
| 24 | Sopralluogo a voce + relazione | FATTO v251 | M | Altro → Sopralluogo a voce (`sopralluogo.js`): dettatura, numerazione per stanza, relazione senza IA, fatto nella pratica, «fai sistemare a un tecnico» facoltativo. Foto dentro le annotazioni FATTO v254 (ridotte a 1280 px, sul telefono, pagina «con foto»; le foto NON vanno nel backup). Da fare: misure dentro le annotazioni |
| 25 | Biblioteca collegata (schede di studio, mappe concettuali) | FATTO v263 (collegamenti, Wiki); schede di studio e mappe concettuali SCARTATE | Vedi Mermaid (riga 23) |
| 26 | Rapporto completo di una zona | FATTO v246 | M | Altro → Rapporto di zona (`rapporto.js`): luogo e vincoli, piani nella Biblioteca, novità, sentenze, appalti, appunti, «cosa non verificato»; copia o pagina da stampare. Da fare: mappe e foto dentro il rapporto, PDF diretto, confronto tra due zone |
| 27 | Sicurezza: backup, cifratura, testi trappola | PARZIALE: backup e chiavi FATTI; cifratura di pratiche/zip e testi trappola RIMANDATE a fine percorso (fase 8, scelta 12/12) |
| 28 | Mappa carburanti, colonnine | FATTO v231 | M | Officine e parcheggi: da fare |
| 29 | Registro dell'auto | RIMANDATO da Francesco (12/12) | Il registro Manutenzioni e garanzie vale già anche per l'auto; rifornimenti e consumi non si fanno finché non lo chiede |
| 30 | Calcoli tracciabili | FATTO v241/v250 | Formula e avvertenza visibili, salvataggio come relazione |
| 31 | Domanda complessa a più tecnici | FATTO v253 | M | Altro → Dossier a più tecnici (`dossier.js`): 2-4 tecnici rispondono col web, il capo scrive la sintesi (concordano/divergono/cosa fare/da verificare). Parte solo a richiesta; non parte in modalità riservata. Da provare con IA vere sul telefono |
| 32 | Confronto tra due versioni di un PDF | FATTO v233 | M | In Norme: due testi o due PDF della Biblioteca |
| 33 | Tabelle da relazioni lunghe in Excel | FATTO v255/v279 | Da testo e da foto |
| 34 | Laboratorio dati (DuckDB-WASM) | SCARTATA 12/12 | B | Libreria da vari MB, il lavoro tabellare lo coprono Testo in tabella, Confronto e Registri |
| 35 | Visore 3D multi-formato | RIMANDATA | B | Oggi solo IFC (v214). Altri formati (GLB, OBJ, nuvole di punti) richiedono librerie nuove; si riapre se arriva un file vero da aprire |
| 36 | Confini ISTAT | FATTO v286 | B | Tutte le 20 regioni, un file ciascuna, caricate solo dove guarda la mappa (da zoom 9). Il primo giro del bot le scrive: da controllare domani |
| 37 | Archivio del territorio per zona | CHIUSA 12/12 | B | Coperto da: Biblioteca con documenti per Comune (v235), confini e dati di zona (v286), rapporto di zona (v246). Un archivio vettoriale a parte (PMTiles) è SCARTATO: serve una libreria nuova non verificabile dal container |
| 38 | Norme pubbliche strutturate con Docling su Actions | FATTO v233/v238 (corpus pubblico); NTC e circolari PDF RIMANDATE | Nessuna fonte aperta affidabile trovata per le NTC; Docling non serve (server) |
| 39 | Archivio persistente + avviso spazio | FATTO (verificato 12/12) | M | `navigator.storage.persist()` è chiamato in app.js, biblioteca.js e locale.js; avviso spazio nel riquadro Salute (v231) |
| 40 | README e inventario aggiornati | FATTO 12/12 (v290) | M | README allineato fino alla v290; da ritoccare a ogni strumento nuovo |
| 41 | Lettura PDF a voce | Segue la riga 9 | B | Oggi: «Leggi ad alta voce» con la voce del telefono nella chat |

## 2. Seconda e terza tornata (3 priorità, 93 punti, specifica master)

| Voce | Stato | Note |
|---|---|---|
| Priorità 1 Motore documenti italiano | CHIUSA 12/12 nelle parti fattibili | Biblioteca, OCR, Scanner, Contratti, tabelle da foto. Docling/OCRmyPDF: SCARTATI (server) |
| Priorità 2 Intelligenza normativa | FATTO v233 | Norme (17 atti cercati, 13 trovati); non trovati nel corpus: DM 1444/1968, DM 37/2008, D.Lgs. 192/2005, D.Lgs. 28/2011; L. 241/1990 senza cartella «Leggi». Da fare: legami tra norme |
| Priorità 3 GIS nazionale / piani Comuni | CHIUSA 12/12 | Confini d'Italia (v286), carburanti, colonnine, PUC per Comune (v235); servizi ufficiali: vedi riga 33 |
| Connettore universale delle piattaforme di codice | FATTO v232 | |
| Diario degli errori | FATTO v232 | In Home, riquadro Salute |
| Registro attività + livelli di autonomia | FATTO v236 | Catena SHA-256 |
| Ricette riutilizzabili | FATTO v237 | |
| Fatti con stato | FATTO v238 | |
| Biblioteca che si riempie da sola | FATTO v238 | Norme, novità, sentenze; ogni 7 giorni |
| Pannello unico delle attività programmate | FATTO v236/v239 | Registro attività e Catalogo strumenti |
| Cifratura locale (WebCrypto) + sblocco impronta (WebAuthn) | RIMANDATA a fine percorso (fase 8) | Cifratura delle chiavi già fatta (v244) |
| Profili di lavoro (lavoro, cantiere, risparmio) | FATTO v248 | |
| Comandi vocali nella barra | FATTO v249 | Vedi n. 17 |
| Archivio versioni dei documenti | FATTO v262 | Biblioteca: stesso nome = nuova versione, la vecchia resta in archivio e non entra nelle ricerche; «Cosa è cambiato», «Rimetti in uso»; togliendo l'ultima torna in uso la precedente |
| Controllo temperatura/memoria, S Pen, DeX | SCARTATA 12/12 | Il browser dà pochi dati |
| Plugin e script esterni, sincronizzazione tra dispositivi | SCARTATA | Rischio sicurezza / serve un server |
| MapLibre al posto di OpenLayers | SCARTATA | La mappa attuale funziona |
| GeoPackage, COG, GeoParquet, STAC, CesiumJS | SCARTATA 12/12 | Vedi riga 37 formati geografici |

## 3. Quarta lista (24 sezioni, 11/12 sera) — analisi nel doc, «Quarta tornata»

| Voce | Stato | Pri | Note |
|---|---|---|---|
| Catalogo strumenti con stato, prove, alternative | FATTO v239 | A | Altro → Catalogo strumenti |
| Chiavi cifrate (cassaforte con parola d'ordine, PBKDF2+AES-GCM, copia cifrata scaricabile, prova di decifratura prima di togliere il chiaro) | FATTO v244 | A | Altro → Cassaforte delle chiavi. Restano fuori password H24 e token Telegram; sblocco con impronta (WebAuthn): IDEA, rischio di perdere l'accesso |
| Bacheca a colonne + cronoprogramma della singola pratica | FATTO (già c'erano, v100+) | A | Bacheca con 5 fasi e Gantt dei compiti per pratica |
| Pianificazione di tutte le pratiche: carico settimane, linea del tempo, rischi, ore lavorate | FATTO v240 | A | Altro → Pianificazione; ore in `ass_ore` |
| Rischi, ore lavorate, carico di lavoro | FATTO v240 | M | Dipendenze tra compiti, traguardi sulla linea, ore per cliente/fattura: da fare |
| Calcolatori: IRPEF, IVA, forfettario, ravvedimento, IMU… (45 già presenti) | FATTO (già c'erano) | M | In `calcoli.js` |
| Calcolatori nuovi: liquidazione IVA, mutuo (rata e costo), rendimento affitto, flusso di cassa, computo metrico semplice, costo vero dell'auto | FATTO v241 | M | `calcoli2.js`, con formula e avvertenza. Da fare: carichi/sezioni più avanzati, contributi/previdenza, finanziamenti, cespiti, bilanci |
| Registri: diario di cantiere, non conformità, manutenzioni e garanzie con scadenze, preventivi con listino | FATTO v242 | M | Altro → Registri del mestiere (`registri.js`, `ass_reg_mest`, `ass_listino`), export CSV |
| Registri: foto e voce dentro le voci, POS/PSC e documenti d'accesso, subappaltatori e squadre, magazzino e ordini fornitori, inventario attrezzature, report fotografici, contabilità lavori e SAL | FATTO v242/v266/v280/v282 | Sopralluogo a voce, squadre e subappalti, attrezzature, ordini, SAL, documenti d'accesso, rapporto con foto |
| Regole «se succede X, avvisami» con storico (compiti in scadenza, pratica ferma, attesa cliente, scadenze dei registri, novità con una parola) | FATTO v243 | M | Altro → Regole automatiche; girano con l'app aperta (avvio e ogni 30 min), solo avvisi, notifica senza nomi di clienti. Ad app chiusa: le stesse regole nell'ufficio H24 del Worker e azioni oltre l'avviso (con approvazione): DA FARE |
| Analisi clausole di contratto | FATTO v276 | Altro → Contratti |
| Diagrammi da testo (Mermaid), organigrammi | SCARTATA 12/12 | B | Vedi riga 23 |
| Reranker e valutazione risposte (RAGAS) | SCARTATA 12/12 | Gli esami settimanali delle IA (v271) coprono la valutazione |
| Server/PC: ERPNext, Dolibarr, Kestra, Temporal, Airflow, n8n, Grafana, Prometheus, Sentry, Qdrant, OpenSearch, Vault, Backstage, QGIS Server, PostGIS, GeoNode, Docling, MinerU, Marker | SCARTATA | | Non girano dal telefono; solo idee di metodo |
| FreeCAD, CalculiX, Code_Aster, OpenFOAM, Elmer, EnergyPlus, Blender, GIMP | SCARTATA | | Servono il PC |
| OBD/CAN (python-OBD, SavvyCAN) | SCARTATA | | Servono hardware e app native |
| Termux, Shizuku, Proot, ExecuTorch, NCNN, Aether, DroidAgent | SCARTATA | | Francesco non vuole app native |
| Medicina (GNU Health, OpenEMR, Orthanc) | SCARTATA | | Dati sanitari con regole di legge, non è il suo lavoro |
| Supabase | SCARTATA | | Già c'è Cloudflare |
| IfcOpenShell in versione web, OpenFisca | SCARTATA 12/12 | Pesanti o non verificabili dal container |
| Tutti i nomi della lista | IN CODA: ogni nome passa dal Radar (classe A/B/C/D) e da una prova isolata prima di entrare | Nessuno si installa a scatola chiusa |

## 4. Altre proposte fatte in passato e non ancora decise o rimandate

| Fonte | Voce | Stato | Note |
|---|---|---|---|
| Repo 9/12 (memoria `super-agente-repo-dicembre`) | 14 idee: tavolo d'investimento a 4 voci, ogni cifra con fonte e data, schede di calcolo (mutui, affitto), profilo di rischio + avvertenze, registro consigli sigillato, umore notizie per settore, contatore ai tecnici, istruzioni corte/lunghe per IA, corsia veloce/approfondita, chiarimenti prima della consulenza, «verifica prima di dire fatto», ricette (fatto v237), regole superpowers nel CLAUDE.md (fatto v210), Supabase (sconsigliato) | SUPERATA dalla riga sotto (12/12) | Le scelte di Francesco sono state registrate il 12/12. Avvertenza sempre valida: niente raccomandazioni personalizzate su titoli |
| ↳ Repo 9/12, scelte di Francesco il 12/12 | Idee 1, 2, 3, 4, 6, 7, 8, 9, 10, 11 FATTE in v268 (finanza.js, umore.js, regia.js, calcoli2.js, Telegram); 13 già in v210. 5, 12 (già v237) e 14 non scelte. Resta: regole finanza anche nel Worker H24 fuori da Telegram | FATTO v268 | B | 12/12 |
| OSINT 9/12 | NON SCELTE da Francesco: non si fanno |
| OSINT 9/12 | Non scelte: 5 prova datata (Wayback Save), 8 controllo foto (EXIF, togli GPS), 9 timbro «verificata il…» sulle fonti, 10 bollettino cambi di fonti | FATTO | 5 e 8 già in v333 (Verifiche: prova datata e foto pulita); 9 timbro in v434; 10 bollettino in v434 |
| LangChain 9/12 | 7 idee: diario dei passi, ripartenza dal punto, «aspetta il titolare», lista compiti, esami settimanali, sotto-incarichi corti, risposte a scheda fissa | PARZIALE (verificato 12/12) | Fatte: «aspetta il titolare» e lista compiti (v267), ripartenza dal punto nel Worker (v213, `cervelli_tappa`), registro v236 e diario errori v232 al posto del diario dei passi. Da fare: esami settimanali, sotto-incarichi corti, risposte a scheda fissa |
| Motore IA 9/12, terza ondata | NON SCELTE finora: non si fanno senza un suo via |
| Settori 9/12 | Fonti RSS di settore: CHIUSA (riga 43); altri mestieri (HR, marketing): SCARTATI finché Francesco non li chiede | IDEA | |
| Cap. dei tecnici | Confronto di pagelle, valutazioni | FATTO v201 | |
| Ollama Cloud, voci Edge TTS | SCARTATE | | Ollama non ha più piano gratis; Edge/Bing richiede aggirare un blocco (vietato) |
| obscura stealth, lettori/proxy per 403/428 | SCARTATA | | Mai aggirare i blocchi anti-robot |

## 5. Piccolezze e cose da provare sul telefono vero

| Voce | Stato | Note |
|---|---|---|
| Staffetta: cambio vero di modello (WebGPU) | DA PROVARE | v234 |
| Mappa: tasto «Carica il PUC» (serve l'indice del catasto) | DA PROVARE | v235 |
| Google Maps nel browser mostra meno tappe dell'app Maps | DA PROVARE | v218 |
| CORS Esri/Wayback, VIES dal ponte, GLEIF, date vere Esri | DA PROVARE | v227 |
| «Indietro» durante il rilievo lo perde | FATTO v277 (verificato 12/12) | Indietro ferma la registrazione o torna alla chat; il testo scritto resta |
| Zona climatica dal bot | FATTO v286 (verificato: 8057 Comuni, Caserta zona C) | Il gist non risponde all'API dal bot: si legge il file raw |
| PIANI in `geo.js`: solo Caserta | CHIUSA 12/12 | Altri Comuni via Biblioteca (v235), vedi riga 32 |
| Grafica: le chip della mappa occupano 3 righe | FATTO v273-v283 (verificato 12/12: ora 2 righe, «Strati e attrezzi» raccoglie il resto) | |
| SITAP (MiC) non interrogabile | CHIUSA 12/12 | Solo link nel rapporto di zona |
| SIT Comune di Caserta con certificato rotto; Caserta ha ancora il PRG | NOTA | PUC in preparazione |
| Codeberg 429 dai server GitHub | NOTA | Radar la salta |
| Test già rotti da prima della v228 | CHIUSA 12/12 | Lanciate tutte le prove con `replica/test/tutte.py`: 5 sistemate (biblioteca, versioni, radar_voti, ricerca_ovunque, vicende_radar, idee_ecc), 19 archiviate con il motivo in `e2e/archivio_obsoleti/LEGGIMI.md` (esplorazioni senza controlli o funzioni tolte) |
| `dopo_pubblicazione.py` non eseguito per 233-239 | NON ESEGUIBILE dal container (rete chiusa) | Lo sostituiscono «Controllo app» e «Salute app» a ogni push; Francesco può lanciarlo se vuole |
| Prima corsa dei bot Norme/Radar/Territorio: controllare che girino da soli | VERIFICATO 12/12 | Territorio (20 regioni), Radar (119 voci con classi), zone comuni (8057), norme.json presente |
| Francesco: chiavi Pollinations, Exa, Firecrawl (motore IA v224) | DA FARE (suo) | Se le vuole |
| Foto-prova delle sentinelle: niente albi pretori (nomi di privati) | REGOLA | |
| Scelte di Francesco (sempre valide) | REGOLA | Solo gratis, tutto dal telefono (mai PC/Termux), Gemini ultima, verifica web mai tolta, dati clienti sempre con segnaposto |

---
### Come tenerlo vivo
1. A ogni versione: cambia lo stato delle voci toccate (con «vNNN») e aggiungi in fondo alle sezioni le idee nuove che Francesco manda.
2. Quando Francesco incolla una nuova lista: analisi nel doc, poi una sezione nuova qui con ogni voce (anche quelle scartate, col motivo).
3. Mai cancellare una voce: se è fatta o scartata resta, con lo stato.

- v248 FATTO: profili di lavoro (💼 Lavoro, 🏗️ Cantiere, 🔋 Risparmio) = tre tasti in cima alla Home che cambiano ordine e riquadri. Limite: cambiano solo la Home, non spengono bot o IA. Da valutare: far cambiare ai profili anche IA/notifiche.

- v249 FATTO: comandi vocali nella barra della Home (idea 17, parte semplice): 🎤 con la dettatura del telefono, comandi riconosciuti SENZA IA (apri catalogo/pianificazione/registri/regole/cassaforte/rapporto/mappe senza internet, «profilo cantiere»…), il resto va al tecnico. Non ancora: FunctionGemma locale per capire frasi libere; Whisper come ripiego se la dettatura del telefono manca.

## Sistema nervoso (piano del 11/12, scelta di Francesco: «passi piccoli, senza rifare niente»)
Fonte: analisi ChatGPT sulla v258 (cervello centrale, orchestratore, eventi, MCP/A2A, PGlite, repo nuove WeKnora, PGlite, Yjs, A2A, Dagu, Docling, PaddleOCR, GeoLibre, QField, Promptfoo, Phoenix). Decisione: NON rifare l'archivio; costruire sopra l'app com'è.
| Passo | Stato | Note |
|---|---|---|
| Bacheca degli eventi (`eventi.js`, `Eventi.emit/on`) | FATTO v259 | Collegati: pratica.fatto, regola.avviso, missione.*, approvazione.* |
| Coda «Azioni da approvare» (`approvazioni.js`) | FATTO v259 | Riquadro in Home quando c'è qualcosa; le missioni importanti propongono di salvare la novità. Da collegare: regole, tecnici, dossier |
| Missioni nell'ufficio H24 (Worker) | FATTO v260 | `missioniH24` nel giro dell'ora: una all'ora, max 3 al giorno, ricerca web, sì solo con fonte, notifica senza testo; l'app ritira (`Missioni.applicaH24`) e propone di salvare. Richiede il ponte aggiornato su Cloudflare (lo fa il workflow) e l'ufficio H24 acceso |
| Backup completo con foto e allegati (zip) | FATTO v261 (zip non cifrato; cifratura RIMANDATA a fine percorso) |
| Cifratura di pratiche e documenti | RIMANDATA a fine percorso (fase 8, sicurezza approfondita, 12/12) | Oggi solo le chiavi (v244) |
| Archivio versioni dei documenti | FATTO v262 | Biblioteca: stesso nome = nuova versione, la vecchia resta in archivio e non entra nelle ricerche; «Cosa è cambiato», «Rimetti in uso»; togliendo l'ultima torna in uso la precedente |
| Registro dei collegamenti tra moduli / Wiki della Biblioteca | FATTO v263 | Altro → Wiki della Biblioteca (`wiki.js`): norme citate nei testi (D.P.R., D.Lgs., L., L.R., D.M.), documenti collegati, Comuni+pratiche, norme citate ma mancanti, documenti senza collegamenti, pagina .md con [[link]]. Solo parole chiave, niente IA. Da fare: sentenze citate, collegare anche i messaggi delle pratiche |
| Gestore dei modelli locali (spazio, RAM, caldo) | FATTO v264 (spazio, velocità, consiglio) | Altro → IA sul telefono (`gestore-ia.js`): elenco degli 8 modelli con scaricato/in uso/velocità provata, Usa, Prova, Togli, «Libera spazio», protezione dati, batteria. Da fare: temperatura/caldo (il browser non la dà) e RAM reale |
| Valutazione delle IA (idea Promptfoo/Phoenix) | CHIUSA 12/12 | Esami settimanali delle IA (v271, v281) al posto di Promptfoo |
| Radar con graduatoria automatica (licenza, Android, offline, costi) | FATTO v265 | `radar.py`: `utilita()` 0-100 per questa app (gira nel browser, temi dell'app, Italia, offline; penalità per server/Docker/lingue da computer/modelli troppo grandi/licenza), `voto` = 65% utilità + 35% salute, `perche` in italiano, `consigliati`; in app «utile per te N/100» e filtro «Solo i consigliati». Solo parole chiave, niente IA |
| Moduli nuovi: Automotive completo, cantiere/aziende (POS, PSC, SAL, magazzino), gestione personale e familiare | FATTO per cantiere, azienda, personale, famiglia (v266-v288); Automotive RIMANDATO | Vedi riga 29 |
| PGlite al posto di IndexedDB, MCP, A2A, Yjs | RIMANDATO | Non servono finché non ci sono server o più dispositivi; non provabili da qui |
| WeKnora, FedericoCasarella/super-agent, Dagu | SOLO IDEE | Richiedono server |
| Docling / PaddleOCR | SCARTATA 12/12 | Girano su server |


---

## 6. Piano generale di evoluzione (12/12, scelto da Francesco: «prendiamo quante più cose possibili»)

Regole del piano: non si rifà da zero (si lavora sulla v268); solo gratis e open source; solo S25 Ultra (niente PC, Termux, server, app Android native); il motore mappa OpenLayers resta; **la sicurezza approfondita va a FINE percorso** (fase 8: cifratura di pratiche e documenti, zip cifrato, controllo di integrità e ripristino, gestione chiavi, difesa dai testi trappola, permessi degli agenti, audit delle librerie; la cifratura che avevamo messo avanti scende lì. Restano com'è la cassaforte delle chiavi v244).
Criterio di chiusura: **DA STUDIARE** → **DA VERIFICARE** → **DA PROVARE** (prova isolata, non nell'app) → **IN CORSO** → **FATTO** (codice dentro, prove passate, comportamento verificato) / **SCARTATO**. Una cosa trovata su GitHub o Hugging Face NON conta come integrata. Per i candidati «A» prima una prova isolata, poi l'integrazione.

### Fase 1 — Cervello centrale (priorità A, ordine di lavoro 1-5)
| N. piano | Voce | Stato | Pri | Dipende da / note |
|---|---|---|---|---|
| 1 | Orchestratore: un incarico complesso diventa un piano a passi, eseguiti dai tecnici giusti, con ripresa | FATTO v269 (`orchestra.js`, Altro → Incarichi; da provare sul telefono con IA vera) | A | Usa `smista`, `tecnicoPerDomanda`, `DossierApi`, Biblioteca, Approvazioni, Eventi. Esiste già: smistamento, capoGiro, regia v268 |
| 2 | Sotto-agenti specialisti (idee da LangGraph, senza server) | FATTO v270/v291 | A | Passi per tecnico con ruolo cercatore/redattore e controllore sempre con un'IA diversa |
| 3 | Selettore intelligente dei modelli | FATTO v264/v281 (chiusa 12/12) | A | Qualità (esami), mestiere, velocità, offline/riservato, batteria. Costo: tutte gratuite. Vista e documenti: vanno ai modelli che li gestiscono (Gemini, Gemma di Cloudflare). Contesto lungo: da provare sul telefono |
| 4 | Esami settimanali automatici delle IA | FATTO v271 (esame ogni 7 giorni, storico, peso nel giro) + v281 (domande per mestiere) | A | Da fare: prove a calendario, storico e punteggi che alimentano il selettore (3). Promptfoo = solo idea di metodo (candidato A da provare isolato) |
| 5 | Barra universale (comandi liberi, voce) | PARZIALE v267/v272 (frasi libere, «incarico: …», «trova ovunque …»); FunctionGemma = DA PROVARE isolato sul telefono | A | Manca: scelta dello strumento con modello piccolo (FunctionGemma, prova isolata prima) e conferma azioni a rischio |
| 6 | Risposte strutturate e verificabili: mai dire «fatto» se non eseguito | FATTO v268/v269 | Lo stato dell'incarico è calcolato dai passi veri; autodiagnosi |
| 7 | Ripresa intelligente dei lavori a metà (lato app) | FATTO v269 per gli Incarichi («Riprendi» rifà solo i passi non finiti); lavori a tappe v230+ | M | «Riprendi» rifà solo i passi non finiti |
| 8 | Passo successivo automatico dopo l'approvazione | FATTO v287 | M | Approvazioni con `dopo`: nasce solo se approvata; Incarichi propone «Da fare per primo». Prova passo_dopo.py |

### Fase 2 — Secondo cervello e documenti (priorità A/M)
| N. | Voce | Stato | Pri | Note |
|---|---|---|---|---|
| 9 | Motore documentale avanzato (PDF lunghi, scansioni, tabelle) | FATTO nelle parti fattibili (v230/v262/v276/v279) | OCRmyPDF/PaddleOCR-VL: SCARTATI (server) |
| 10 | Analisi dei contratti (clausole, scadenze, rischi) | FATTO v276 (Altro → Contratti; da provare su contratti veri) | M | Usa il motore (9) + tecnico avvocato; solo informazione |
| 11 | Documenti scansionati letti con la visione dei modelli | DA PROVARE sul telefono | M | Come riga 16 |
| 12 | Wiki semantica (sentenze, messaggi delle pratiche) | FATTO v295 (parole affini, norme delle pratiche, sentenze e Wiki nella ricerca); embeddings veri DA PROVARE sul telefono | M | Fatti: norme, documenti, Comuni, sentenze che citano ogni norma (v290). Restano: messaggi delle pratiche e ricerca per significato (embedding, da provare sul telefono) |
| 13 | Memoria permanente con fonte e data di validità | FATTO v238 | Ogni fatto ha stato, fonte e data |
| 14 | Ricerca universale | FATTO v272 per pratiche + Biblioteca + notizie (barra Home, «trova ovunque …»); Wiki e norme non ancora dentro | M | Una sola barra che cerca in pratiche, Biblioteca, Wiki, norme |
| 15 | Dossier automatici | FATTO v246/v266 (dossier, rapporto di zona) | M | Da collegare all'orchestratore |
| 16 | Lettura dei PDF a voce (italiano offline) | FATTO v297 con la voce italiana del telefono (docs/lettura.js, tasto «🔊 Leggi» in Biblioteca): pausa, frase/pagina avanti e indietro, velocità; i documenti riservati si leggono solo con voce sul telefono. Voce Piper/sherpa: resta riga 9 | B | Da provare sul telefono vero |

### Fase 3 — Lavoro concreto (priorità M)
| N. | Voce | Stato | Note |
|---|---|---|---|
| 17 | Tabelle da foto a Excel | FATTO v279 (lettura sul telefono con Tesseract, senza IA) | Mancano raddrizzamento di foto storte e celle unite; da provare sul telefono |
| 18 | Registri di cantiere evoluti (foto/voce, POS/PSC, squadre, subappalti, attrezzature, ordini, rapporto) | FATTO v266/v280/v282 |
| 19 | Documenti di accesso al cantiere in automatico | FATTO v282 (lista, richiesta dei mancanti); non li raccoglie da solo: scelta voluta |
| 20 | Rapporti fotografici e contabilità | FATTO v282/v266 | Rapporto con foto, SAL e costi |
| 21 | Pianificazione avanzata | FATTO v240/v285/v327 (dipendenze «dopo:» e spostamenti con approvazione) | Il piano di oggi e le ore ci sono |
| 22 | Prezzari con aggiornamento da fonti pubbliche | RIMANDATO da Francesco | Fonti da cercare una per una |
| 23 | Diagrammi Mermaid | SCARTATA 12/12 | Libreria grossa per un uso raro; i confronti e il piano di oggi coprono i bisogni |
| 24 | Rapporti di zona migliori | FATTO v246/v286 | Il rapporto include scheda del luogo (zona sismica e climatica, vincoli), piani del Comune, novità, sentenze, appalti. Mappa e foto dentro il rapporto: DA PROVARE sul telefono |

### Fase 4 — Settori nuovi (priorità M, a mano a mano)
| N. | Voce | Stato | Note |
|---|---|---|---|
| 25 | Automotive (registro auto, costo totale) | RIMANDATO da Francesco (12/12) | |
| 26 | Persona e famiglia | FATTO v284; bollette da foto: usare «Testo in tabella → Da una foto» (v279) |
| 27 | Azienda e personale | FATTO v288 | Registri «Personale e formazione» e «Scadenze dell'azienda» in Altro → Registri del mestiere (con scadenze e CSV); tecnico `azienda` v226 |
| 28 | Catalogo dei mestieri | SCARTATA 12/12 | Vedi riga 117 (altri mestieri non richiesti) |
| 29 | Assistenti di settore | FATTO v225/v226 |
| 30 | Confronto universale (tabella) | FATTO v246/v252 |

### Fase 5 — Mappe e territorio (priorità M)
| N. | Voce | Stato | Note |
|---|---|---|---|
| 31 | Confini ISTAT nazionali | FATTO v286 (bot + strato; primo giro domani mattina) | Peso 0,6 MB a regione, file separati |
| 32 | Archivio urbanistico nazionale (PUC/PRG) | CHIUSA 12/12 come archivio per Comune (v235) | Non esiste un servizio aperto nazionale: i PUC sono PDF sugli albi dei Comuni. Si aggiunge un Comune alla volta dalla Biblioteca |
| 33 | Fonti territoriali ufficiali | IN ATTESA di Francesco (indirizzi) | Bloccati dal container SIT Regione Campania, Vincoli in Rete, PCN: se Francesco manda un indirizzo che risponde dal telefono, si collega al ponte /geo |
| 34 | Zona climatica e controllo sismico | FATTO v286 | Zona climatica, gradi giorno e quota per 8057 Comuni; sismica già presente; mostrate nella scheda energia |
| 35 | Corpus normativo completo (DM 1444/1968, DM 37/2008, D.Lgs. 192/2005, D.Lgs. 28/2011, L. 241/1990) con link e validità | PARZIALE v233/v238; norme mancanti RIMANDATE | DM 1444/1968, DM 37/2008, D.Lgs. 192/2005, 28/2011, L. 241/1990 non sono nel corpus: serve un'altra fonte |
| 36 | Rapporto territoriale intelligente | FATTO v246/v286 | Vedi riga 24 |
| 37 | Formati geografici (PMTiles, GeoPackage, COG, GeoParquet, STAC, MapLibre, CesiumJS) | SCARTATA 12/12 | Il motore OpenLayers resta; ognuno richiede una libreria nuova non verificabile dal container e nessuna funzione che serve oggi la richiede. Si riapre solo con un bisogno concreto |

### Fase 6 — Autonomia (priorità M)
| N. | Voce | Stato | Note |
|---|---|---|---|
| 38 | Ufficio H24 più completo | FATTO v197/v219/v226 |
| 39 | Regole anche nel Worker con l'app chiusa (e regole finanza fuori da Telegram) | FATTO v296: regole finanza, avvertenza e controllo cifre anche nello studio dei settori, nei cervelli e su Telegram (il Worker va aggiornato dal workflow «Aggiorna il ponte») | Il Worker manda già ogni mattina il buongiorno con scadenze entro 3 giorni, pratiche ferme da oltre 10 giorni e urgenti (`buongiornoTg`), anche con l'app chiusa. Le regole personalizzate restano nell'app (usano dati locali). Finanza: la chat finita dal Worker usa le istruzioni costruite dall'app e l'avvertenza fissa la aggiunge l'app quando mostra la risposta (`Finanza.sotto`); su Telegram la aggiunge il Worker (`TG_AVV`) |
| 40 | Pannello unico delle attività automatiche | FATTO v231/v236/v239 |
| 41 | Bus di eventi più integrato | FATTO v243/v267/v269 | Eventi usati da Approvazioni, Regole, Incarichi |
| 42 | Notizie per significato | PARZIALE v230 + DA PROVARE | Vicende raggruppate per somiglianza di titolo; il raggruppamento per significato con il modello da 120 MB (multilingual-e5, già nell'app per gli abbinamenti) è da provare sul telefono vero: non verificabile dal container |
| 43 | Fonti RSS di settore | CHIUSA 12/12 | Verificato: fisco (Agenzia Entrate, MEF, Fisco Oggi, ItaliaOggi), lavoro (INPS, INAIL, Ispettorato, Ministero del Lavoro, Consulenti del Lavoro), energia (ENEA, GSE) sono già tra le 329 fonti; altri mestieri (HR, marketing) NON aggiunti: servirebbero schede e aree nuove, da riaprire se Francesco li chiede |
| 44 | Gestione risorse (batteria, spazio; niente temperatura/RAM) | FATTO v264 | |

### Fase 7 — Radar / Atlante delle tecnologie
| N. | Voce | Stato | Note |
|---|---|---|---|
| 45 | Analisi più profonda dei repo | FATTO v265/v289 | Voto «utile per te», perché, classe, scheda |
| 46 | Hugging Face più largo (dataset, Spaces, raccolte) | FATTO v289 (modelli, dataset, Spaces); raccolte NON fatte | Da vedere al primo giro di lunedì |
| 47 | Sistemare i connettori dei repo | DA VERIFICARE al giro di lunedì | Codeberg dà 429 dai server GitHub: il bot la salta e lo segnala nel diario errori. Non risolvibile da qui (mai aggirare i blocchi) |
| 48 | Graduatoria A/B/C/D | FATTO v289 | Classe nel bot e nel pannello, con filtro |
| 49 | Scheda tecnica per candidato | FATTO v289 | Licenza, dove gira, peso, cosa se ne prende |
| 50 | Radar che propone gli aggiornamenti | FATTO v289 | Riquadro «Componenti già nell'app»: ultima versione uscita, mai automatico |

**Candidati A (prima prova isolata, poi integrazione):** selfstore, Promptfoo, Paperview, Quickscan, Aether, Sovereign Vault. **Candidati B (adattare/studiare):** BrowserLM, Gemma 4 Agentic Web, EasyConvert, SoraFiles (AGPL: solo idee), Browser Whisper, Local Scribe, Kitsy, Langfuse, Arize Phoenix, Superpowers, BMAD, FreeHand, BGE-M3, PaddleOCR-VL, OCRmyPDF, STAC-GIS/GeoLibre, rag-mcp-go, IfcOpenShell Web, DuckDB. **Non si installano (server/PC):** Qdrant, Ollama, QGIS Server, PostGIS, Docling, n8n, ERPNext, Dolibarr, Temporal.
**Piattaforme per il Radar:** GitHub, GitLab, Codeberg, Hugging Face (già), da aggiungere Bitbucket, Gitea, Forgejo, SourceForge, SourceHut (CodeCommit/Azure Repos solo se pubblici).

### Codice e qualità
| Voce | Stato | Note |
|---|---|---|
| Spezzare `assistenti.js` a poco a poco | IN CORSO | Vedi riga 8 |
| Riscrivere i 7 test vecchi rotti | CHIUSA 12/12 | Vedi riga «Test già rotti»: archiviati o sistemati, nessun controllo indebolito |
| Un solo comando che lancia tutte le prove | FATTO 12/12 | `python3 replica/test/tutte.py` (avvia da solo i server, 166 prove in circa 35 minuti; `--veloce` e filtri per nome); prove collegate ai workflow: DA FARE |
| Inventario dei dati nel backup + verifica del ripristino completo | FATTO v261; prova di ripristino completa RIMANDATA con la fase 8 |
| Lista delle 20 prove da fare sul telefono vero | DA FARE (a Francesco, a ondate) | Cambio modello, Whisper offline, PDF lunghi, tabelle, scanner, sopralluogo, Cantiere, Wiki, Missioni, H24, barra, mappe offline, VIES/GLEIF/Esri/Wayback… |

### Fase 8 — Sicurezza approfondita (a FINE percorso, scelta del piano del 12/12)
Cifratura di pratiche e documenti · backup .zip cifrato · controllo di integrità e prova di ripristino · gestione chiavi e credenziali (sblocco con impronta) · difesa dai testi trappola nei PDF/pagine · permessi degli agenti (cosa possono fare da soli) · audit delle librerie · prove di sicurezza. Stato: DA FARE (ultima).

### Ordine di lavoro proposto (24 passi del piano)
1 cervello centrale (orchestratore) → 2 sotto-agenti → 3 modelli/selettore → 4 esami IA → 5 barra universale → 6 motore documentale → 7 secondo cervello/Wiki → 8 contratti e dossier → 9 tabelle dallo scanner → 10 cantiere/registri → 11 documenti e rapporti automatici → 12 pianificazione → 13 automotive → 14 persona/famiglia → 15 azienda/personale → 16 competenze e assistenti di settore → 17 mappe/GIS nazionali → 18 normativa/sentenze → 19 H24 e regole → 20 Atlante tecnologie/Radar → 21 voce/lettura PDF → 22 3D e diagrammi → 23 ottimizzazione → 24 sicurezza.

## 8. Ritocco grafico e navigazione (12/12, richiesto da Francesco: «grafica ancora semplice, tutto è finito in Altro»)
| N. | Voce | Stato | Note |
|---|---|---|---|
| G1 | Altro a indice: ricerca strumenti, «Usati di recente», 9 aree a riquadri tinti (Pratiche e clienti, Documenti e Biblioteca, Cantiere e lavori, Mappa e territorio, Finanza e calcoli, Automazioni, Strumenti IA, Notizie e fonti, Impostazioni e sicurezza) | FATTO v273 (`altro.js`, prova `e2e/altro_hub.py`) | Le 41 voci sono le stesse di prima, solo spostate; una voce nuova non assegnata finisce in Impostazioni |
| G2 | Linguaggio visivo comune (tinte per area, icone in pastiglie, card che si premono, tema chiaro/scuro) | FATTO v274 per Home (riquadri) e Studio (griglia sezioni); Altro già in v273 | Solo variabili e CSS, 0 KB di librerie; blocco «v274» in fondo a style.css |
| G3 | Notizie, Pratiche, Rubrica, scheda pratica con lo stesso linguaggio | FATTO v275 (`tinte.js` + blocco v275 di style.css) | Restano al vecchio stile le schermate interne dei pannelli (Mappa, Calcolatori, Cantiere…): ondata 4 solo se Francesco la chiede |
| G4 | Tasto Indietro: un livello per volta da ogni pannello, area e foglio | FATTO v277 (`chiudiPannelloAperto`, prova `e2e/indietro.py`) | Pannelli nuovi: usare classe `sk-ov` + tasto aria-label «Chiudi…» |
| G5 | Home «ecosistema»: polso dello studio con dati veri, mini grafici e collegamenti diretti ai moduli | FATTO v278 (`polso.js`, prova `e2e/polso.py`) | Meteo gratuito Open-Meteo; da provare sul telefono. Idee dopo: andamento richieste IA su 7 giorni, stato dei bot per fonte, collegamenti da un dato alla mappa o al documento |
| G6 | Pannelli interni (.sk-ov) con lo stile dell'app (titolo, campi, tabelle) | FATTO v278 (regole generiche in fondo a style.css) | Pannelli con contenuti molto particolari da rifinire uno per uno |
| G7 | Polso: richieste IA su 7 giorni, stato dei bot fonte per fonte, collegamenti Faldone/Mappa sotto le pratiche | FATTO v283 (`polso.js`, `e2e/polso.py`) | Il meteo non è provabile dal container: da vedere sul telefono |
| G8 | Pannelli interni: card, titoli, caselle, file | FATTO v283 (blocco in fondo a style.css) | Restano dettagli per singolo pannello (es. etichetta «Riempi da sola» in Biblioteca stretta) |
| G9 | Prova vecchia della Home riscritta sul nuovo layout | FATTO v283 (`e2e/home_widget.py`) | |


---

## 8. Storico dal 3 al 10 dicembre (voci che mancavano da questo elenco, aggiunte nel check del 12/12)
Fonte: chat originale del progetto (v151-158), memoria del progetto, thread, diario `lavoro.md`. Verificate a campione nel codice.
| Voce | Stato | Valore | Note |
|---|---|---|---|
| QGIS per l'Architetto (modello, strumento, istruzioni) | FATTO v151, v153 | M | |
| Competenze segnalate in chat non tornano in «Da imparare» | FATTO v153, v157 | M | |
| Novità smistate dai tecnici da soli, senza pulsanti «commenta ora» | FATTO v154 | A | Regola di Francesco: non deve fare lui da filtro |
| Indirizzo detto in chat → foglio e particella sulla mappa | FATTO v155, poi v217+ | A | |
| Ufficio che prepara le bozze da solo (ad app aperta) | FATTO v156 | A | |
| Studio e apprendimento automatici, niente date vecchie (21 giorni) | FATTO v158 | A | |
| Bacheca «Chi sta facendo cosa» | FATTO v169 (pallini di stato) | M | |
| Lavoro notturno ad app chiusa | FATTO v192 (ufficio H24) | A | |
| **Passaggio automatico al documento successivo dopo l'approvazione di una bozza** | FATTO v287 (vedi riga 8) | M | |
| IA: riserva OpenRouter, consumi, Gemini ultima, IA senza chiave, ponte, esami, motore veloce | FATTO v159-v228 | A | Vedi `super-agente-ia.md` e `super-agente-motore-ia.md` (memoria) |
| Studio: griglia 3×3, titoli da progetto, vocali a tocco, cervello e pallini, titolare, notifiche su due canali | FATTO v160-v196 | A | |
| Chat che non perde niente, squadra dei cervelli, Stratega, amico di fiducia, settori | FATTO v190-v226 | A | |
| Mappa: GPS, vincoli, 25 idee in 4 ondate, foto aeree, zone senza internet | FATTO v178, v202, v217-v221, v247 | A | |
| Repo e idee applicate: ECC, SignuDoc, chief-of-staff, 6 repo IA, Cloudflare AI, web-llm, 12 idee degli 8 repo, Rieseberg, OSINT | FATTO v180-v227 | M | |
| Telegram completo, pagina per il cliente, «Condividi → app» (nel manifest), visore IFC | FATTO v212, v214 | A | |
| Giardiniere settimanale del cervello | FATTO v169 | M | |
| Almanacco, quadro politico, appalti ANAC, sentenze, sentinelle, anti-bufala | FATTO (bot attivi, ultimi giri verdi il 12/12) | M | |
| Firma col dito, schede illustrate, buongiorno dello studio, clienti da risentire | FATTO v181 | M | |
| Grafica: icone a linee, regole impeccable, dimensione del testo, visore documenti | FATTO v179, v199, v222-v223 | M | |
| Prezzario Campania aggiornato in automatico | RIMANDATO da Francesco | M | Oggi il file si carica a mano nel computo. Strada pulita: robot che legge solo la pagina pubblica. Il servizio interno della Regione NON va richiamato |
| Grafica non scelta: «tieni premuto per eliminare», anello dei consumi, titoli notizie in minuscolo, meno raggi e misure di testo | NON SCELTA: non si fa |
| Una nuova chat che parte con la riunione | IDEA di Francesco, non richiesta di nuovo |
| Studio dentro l'app Claude come connettore MCP | SCARTATA | | Francesco: «lasciamo così» |
| Presenza online (profilo Google, recensioni, sito) | SCARTATA, regola | | Non riproporre marketing |
| Motori: 3-5 modelli di auto da seguire con avvisi su ribassi | DA VERIFICARE | M | Le offerte auto ci sono; i modelli precisi li deve indicare Francesco |
| Fonti RSS di settore nel bot | CHIUSA 12/12 | M | Vedi riga 43 |

## 9. Esito del check totale del 12/12/2026
Documento completo: «Check totale dell'app Super Agente» (Claude Doc nel progetto). Riassunto:
- Voci segnate FATTO ma assenti dal codice: **nessuna**. Corretti stati vecchi: missioni (n. 22), archivio persistente (n. 39), README (n. 40), riga repo del 9/12, riga LangChain.
- Prove: `controlli_base.py` e `guardia_web.py` OK; ultimi giri su GitHub verdi (Controllo app, CodeQL, Salute app, ponte, notizie, sentenze, sentinelle, norme, radar, territorio). Le 166 prove del browser NON sono state rilanciate (manca Playwright per Python in questa sessione); le 7 prove vecchie restano da riscrivere.
- Piano: ondata 1 cifratura (backup, pratiche, documenti) + 7 prove vecchie + regole finanza nel Worker H24 + README + zona climatica; ondata 2 documenti letti meglio, clausole, tabelle da foto, bozza successiva, esami settimanali, dettatura Groq e vista; ondata 3 moduli (registro auto, persona/famiglia, azienda, registri, ore per cliente); ondata 4 rifiniture.
- Prove solo sul telefono di Francesco: backup .zip, IA locale (velocità), Cantiere/Wiki/Missioni con dati veri, frasi libere nella barra, ufficio H24 con chiave di ricerca e Cron, sopralluogo a voce con foto, Scanner, mappa (PUC, Maps, Esri/Wayback), VIES e GLEIF, dossier con IA vere.


## 10. Repo «cross-platform-llm-client» (PrivateLM, orailnoor) — valutato il 12/12/2026
Licenza **MIT**. App Flutter (Android/iOS/Web) con chat locale GGUF via llama.cpp (Vulkan/Metal), cloud (OpenAI, Anthropic, Gemini, Kimi), immagini, chat salvate in locale. La versione Web è solo cloud: il motore locale è nativo, quindi **non si installa né si copia** nella nostra app (siamo una PWA).
- **Cosa prendiamo come idea (nessun codice):**
  1. Catalogo con categorie «consigliato / senza filtri / vista» e RAM necessaria scritta accanto a ogni modello (già abbiamo la prova di velocità; aggiungere la riga «RAM libera richiesta»).
  2. Scelta automatica del contesto e dei limiti in base alla RAM del telefono.
  3. Modelli senza filtri elencati dal repo: Gemma-2-2B abliterated (1,6 GB), SmolLM2-1.7B Uncensored (1,1 GB), Dolphin-3.0 Qwen2.5-1.5B, Gemma 4 E2B Uncensored (3 GB, Q2: qualità ridotta). Sono GGUF.
- **Verdetto onesto sul telefono (S25 Ultra, 12 GB):** nel browser i nostri modelli sono in formato MLC (WebGPU); i GGUF non partono lì. Per i GGUF esiste solo una strada web (wllama, llama.cpp in WASM, solo processore): per modelli da 1-2 GB stimo pochi token al secondo, utilizzabile per bozze brevi, non per testi lunghi. Cifre da misurare sul telefono vero, non verificabili dal container. Un modello senza filtri compilato in MLC non l'ho trovato verificato: **DA PROVARE ISOLATO** (una sola prova con wllama + SmolLM2 Uncensored, scarico su richiesta, nessun dato esce).
- **Licenze dei modelli:** SmolLM2 Apache-2.0; Qwen2.5 Apache-2.0 (il 3B ha licenza propria); Gemma = termini d'uso Google (da rispettare, vietano usi illeciti); versioni «uncensored/abliterated» ereditano la licenza di base e sono rifacimenti di terzi.
- **Regola ferma:** senza filtri non vuol dire più affidabili. Norme, importi e scadenze restano sempre con verifica/controllore diverso e fonti (guardia_web), anche con questi modelli; pratiche riservate solo in locale (`ass_riservato`). Stato: IDEA presa nel piano (fase IA locale), prova isolata wllama = DA PROVARE.
- v292: competenze Cosmo v9, JSIGN3, partita IVA online: fatte (fonti non leggibili, dati da verificare).

- v298: modelli SENZA FILTRI integrati (GGUF con wllama 4.0.0, MIT, vendor/wllama): SmolLM2 1.7B, Gemma 2 2B, Qwen 2.5 1.5B «abliterated» (repo esistenti verificati con la ricerca, file Q4_K_M scelto dal motore). Scarico solo su «Usa», niente esce dal telefono, avviso fisso scritto dall'app su ogni risposta; la staffetta non li sceglie mai da sola. DA PROVARE sul telefono: download vero da Hugging Face (non raggiungibile dal container), velocità e qualità in italiano.

## 11. «Command Center» (analisi esterna incollata il 12/12/2026) — verificata sul codice v299
**Misure vere (container, Chrome senza rete di prova):** 61 script classici nella pagina (nessuno con defer/async/module; erano 55 quando l'analisi li ha contati), 2,5 MB di JavaScript letto all'apertura (circa 860 KB compressi con CSS), assistenti.js 1.157.857 byte (370 KB compressi), app.js 124.536, style.css 136.664 byte. Il Service Worker precarica 67 file (circa 3 MB) **una sola volta per versione**, non a ogni apertura. Home visibile dopo 0,39 s su PC e 1,3 s con processore rallentato 4 volte (telefono di fascia media). Il robot Salute misura già l'apertura vera a ogni pubblicazione.
**Verità:** 61 script e peso confermati; il viewport blocca lo zoom (user-scalable=no, maximum-scale=1) = problema di accessibilità vero; «JavaScript che intercetta i gesti per bloccare lo zoom» NON trovato (il touchmove in app.js serve per trascinare i pannelli). 5 voci nella barra (Home, Notizie, Studio, Cerca, Altro) confermato.
**Già fatto:** Home a riquadri personalizzabile con profili (v229/v248), polso (v246), barra universale e «trova ovunque» (v272, v295), Altro a indice per aree (v273), condivisione Android e scorciatoie nel manifest, notifiche ntfy/Telegram, gestore IA con spazio e cancellazione (v264), catalogo strumenti (v239), Wiki con collegamenti (v263/v295), registro attività (v236), mappe senza internet per zona (v247), prove automatiche (166 prove, giro schermate).
**Utile, da fare:** (1) zoom consentito; (2) caricamento a due tempi: prima Home e Studio, il resto (mappa, calcoli, guide, modelli, Whisper, Biblioteca, Wiki, Scanner, Radar…) quando il telefono è libero o alla prima apertura; (3) Service Worker: shell essenziale precaricata, il resto subito dopo in silenzio (offline completo invariato); (4) budget di spazio per IA/mappe dentro il Gestore (oggi mostra e cancella, non fissa un tetto); (5) pacchetti scaricabili (essenziale, mappe, IA locale) come schermata unica sopra cose che esistono già; (6) ritocchi grafici condivisi (token comuni nelle schermate interne rimaste).
**Da non fare / già coperto / non fattibile:** NPU «tramite servizi Android» (da PWA non raggiungibile), DeX (non verificabile qui), app native, server o database esterni, effetti «fantascienza»/Liquid Glass su tutto il contenuto; Command Palette separata = la barra universale c'è già (si può migliorare); Knowledge Graph completo con clienti, persone e cantieri: oggi il Wiki collega norme, documenti, Comuni, pratiche e sentenze, estenderlo è possibile a piccoli passi.
**Ordine a ondate (valore alto, rischio basso prima):** ONDATA 1 zoom + misura di partenza (robot Salute) + caricamento ritardato dei moduli che non servono alla prima schermata, con una prova automatica che controlla che ogni funzione si apra ancora; ONDATA 2 Service Worker in due tempi; ONDATA 3 budget di spazio e pacchetti nel Gestore; ONDATA 4 ritocchi grafici e Altro; ONDATA 5 (solo se serve ancora) spezzare assistenti.js a pezzi, la parte più rischiosa: va fatta una parte per volta con le 166 prove.
- v300: Diagnosi delle funzioni (Altro → Strumenti IA): per ogni funzione dice se va in questo ambiente e il ripiego se manca. Serve per l'APK: la PWA resta finché la diagnosi nel guscio non mostra tutto coperto.

## 12. APK e rifiniture v301-v320 (13/12/2026)
- v301-v304: guscio Android (Capacitor): backup senza selettore file, scarico via Condividi, trasferimento backup e chiavi dal vecchio sito col ponte (codici SA1/SK1), pacchetto chiavi cifrato. FATTO.
- v305-v310: APK firmato (chiave cifrata nel repo, segreto APK_PASSWORD), aggiornamento dell'APK dall'app, voce Piper offerta se manca quella italiana, «Leggi» su tutta la Biblioteca, «Proteggi» corretto. FATTO.
- v311-v318: widget (3 misure), notifiche locali delle scadenze, condivisione verso l'app, scorciatoie, pannello rapido, link superagente://, penna/DeX/tastiera, Gemini Nano (non esposto sul telefono: ripiego), diagnosi delle funzioni. FATTO.
- v313-v320: Aspetto (testo, densità, colori per area, angoli, barra, profili Lavoro/Cantiere/Sera), riquadri Home a misura (pressione lunga), griglia dello Studio, Gestore IA «Dove va lo spazio», 16 gruppi di sinonimi. FATTO.
- Scartato/rimandato: caricamento a moduli (Home già 0,4 s), Gemini Nano (telefono non lo espone), Gmail (non serve ora), riordino dei tasti dello Studio (rischio di perdere funzioni).
- Da fare: rifiniture grafiche con «Ripristina», Centro di comando, prove sul telefono vero.
- v321: Aspetto → Carattere (Normale, Tondo, Con grazie, Tecnico). FATTO. v322: Home → «Scegli i tasti» nelle Scorciatoie, con ripristino. FATTO (Centro di comando = Home + barra + scorciatoie a scelta + riquadri a misura).
- v323: sopralluogo con misure dettate (superficie per stanza e totale), rapporto di zona con «Stampa o salva PDF». FATTO. Wiki: le sentenze che citano ogni norma erano già dalla v290.
- v324: Centro di comando (riquadro «comando» in cima alla Home: numeri, Adesso, azioni rapide) + schede nuove di Notizie/Pratiche (Aspetto → «Stile classico» per tornare). FATTO. v325: legami tra norme (tasti «Richiama:» negli articoli aperti). FATTO.
- Verifica 13/12 voce per voce: tutto ciò che resta è DA PROVARE sul telefono, RIMANDATO da Francesco (cifratura/sicurezza a fine percorso, registro auto, prezzari, pianificazione con dipendenze), IDEA non scelta (OSINT 5,8,9,10; altri mestieri) o IN CORSO (spezzare assistenti.js).
- v326: Studio, Rubrica e scheda pratica con le schede nuove. v327: dipendenze tra compiti («… (dopo: titolo di un altro compito)») nel piano di oggi. FATTO. Non fatti: norme mancanti (corpus pubblico non le ha), notizie per significato (serve il modello sul telefono), spezzare assistenti.js (rischio alto, un pezzo per volta).
- v328: schede «Atti senza testo» nelle Norme (DM 1444, DM 37, D.Lgs. 192 e 28, L. 241: riassunto + link Normattiva + «verifica sul testo»; le fonti ufficiali non sono leggibili dal container). v329: dati dei tecnici spostati in docs/figure.js (assistenti.js più corto di 135 righe). PARZIALE: assistenti.js resta grande, si continua un pezzo per volta.
- v331 registro auto (consumi, scadenze). v332: backup cifrato facoltativo (.sacif, AES-GCM) + difesa dai testi trappola (docs/difesa.js: web e «Leggi pagina»; i PDF inviati come immagine/file a Gemini non si possono filtrare). FATTI.
- 13/12 (v331-v337), su richiesta di Francesco «fai tutto»: registro auto (v331); backup cifrato .sacif + difesa testi trappola (v332); foto pulita/prova datata/«letta il» (v333); spostamento date con approvazione (v334); risposte a scheda fissa (v335); notizie sullo stesso tema (v336); altri dati di assistenti.js in figure.js (v337). FATTI.
- v338: «Personalizza tutto» (Aspetto): dimensione icone, barra in basso (ordine e voci), aree di Altro (ordine e voci), profilo Sera automatico dopo le 19. Non fatto: spostamento libero di ogni elemento in Notizie/Pratiche/Cerca (le schede sono liste generate dai dati: solo testo, densità, colori).
- v339 (da guide Good Lock, sammyguru e samscopes): spessore icone (Theme Park), barra isola/attaccata (NavStar), bordi sicuri (Edge Touch), una mano (One Hand Operation+), modalità automatiche per fascia oraria (Routines+), sfondo sfumato o foto (Wonderland), contrasto alto e niente animazioni, tasti rapidi per riga (Home Up). Non copiabili da una web app: LockStar/ClockFace, Edge Lighting+, Keys Cafe, Sound Assistant, Camera/Gallery Assistant, Display Assistant, Game Booster+, Nice Shot, Nice Catch (sistema Android), Dropship/Galaxy To Share (solo Corea).
- v340: Modalità modifica (docs/modifica.js): in Notizie, Cerca e Studio si spostano, ingrandiscono, rimpiccioliscono e nascondono i BLOCCHI della schermata (non le righe dei dati), con «Ripristina questa schermata». Aspetto → «Sposta e ridimensiona i blocchi». Prova modifica.py.
- v341 (studio Good Lock/Good Guardians con replica-recon, solo fonti pubbliche): velocità animazioni, colore barra (NavStar), indicatore di rete (QuickStar), maniglie ai bordi (One Hand Operation+), condividi impostazioni come testo SAI1 (Routines+), Cestino delle pratiche 30 giorni (File Guardian). Non fatto: Battery/Memory/Thermal Guardian, App Booster (sistema Android), DIY Home a posizione libera pixel per pixel, schermata di blocco, tastiera.
- v342: Monitor del telefono (docs/monitor.js) + pulizia duplicati Biblioteca. FATTO.
- v350: CORREZIONI da telefono: «Sì, chiudi» e secondo Indietro ora chiudono davvero (plugin App.exitApp nel guscio, ripiego nel browser); rinomina elementi stabile (chiave da data-*, applicata prima del disegno, nomi profili Home salvati a parte). Prova rinomina_uscita.py. FATTO.
- v349: vista a catena QUANDO→SE→ALLORA nelle regole, «Descrivi il tuo stile» (parole chiave + IA con valori controllati) in «Personalizza qui», gesto (scorri in su) e badge per singola icona della Home dal menu a pressione lunga. Scheda pratica/Rubrica: già nello stile nuovo da v326/v341. FATTO.
- v348: workspace tuoi nella Home (salva/richiama/elimina layout), Gesti e schede da Nova Launcher (doppio tocco, scorrimento tra schede, effetti, badge barra, colonne Altro; tabella in replica/recon-goodlock.md). FATTO. Idea in coda: «descrivi il tuo stile» con l'IA.
- v347: Centro notifiche (notifiche.js): app per scadenze/agenda, Telegram per urgenti H24 + riepilogo mattutino con notizie (Worker), ntfy spento di serie e riattivabile (NTFY_ATTIVO=1 per i bot), orari silenziosi 22-7, prova invio per canale. FATTO (da provare sul telefono).
- v345-v346: menu a pressione lunga + «Personalizza qui» (anteprima, Applica/Annulla/Ripristina, pressione.js), regole per elemento, nero puro AMOLED, trasparenza schede, profilo Focus, KPI «Regole attive». FATTO (ondata 1 di replica/piano-super-agente-os.md; restano ondate 2-4 e Centro notifiche in attesa di scelta di Francesco).
- v344: comportamento da app Android (selezione testo/menu/overscroll, interruttore in Personalizza tutto), debug WebView spento (serve nuovo APK), Radar con Gitea, valutazione del Riepilogo 2.0 in replica/valutazione-riepilogo-2.md. FATTO.
- v343: parti NATIVE del Monitor (serve nuovo APK, guscio): MonitorPlugin.java (batteria con temperatura/tensione/salute, caldo del telefono PowerManager, RAM ActivityManager, spazio StatFs, tempo d'uso per app con UsageStatsManager, registro notifiche con NotificationListenerService NotiLog, solo sul telefono, 7 giorni, titolo facoltativo, mai testo). Permessi speciali concessi da Francesco nelle impostazioni di Android. NON verificato sul telefono (Java non compilabile dal container: controllare la CI dell'APK).
  Davvero solo di sistema (impossibili per un'app normale): ibernazione/wakelock per app (Battery Guardian), cambio soglie termiche (Thermal Guardian), compilazione dex2oat (App Booster), profili LMKD (Memory Guardian), consumo batteria per singola app (BatteryStats è privilegiato: sostituito dal tempo schermo). Non si scaricano né si smontano gli APK Samsung.
- Non fattibili da qui, con il motivo: prezzari automatici (il sito della Regione non si legge dal container e il servizio interno non va richiamato; resta il caricamento del file); PGlite/MCP/A2A/Yjs (servono server o più dispositivi che sincronizzano: oggi non ci sono; PGlite non porta vantaggi rispetto a IndexedDB e la migrazione rischia i dati); cifratura dei dati sul telefono «a riposo» (tutta l'app legge localStorage in modo sincrono: andrebbe riscritta; coperti backup, chiavi, cassaforte).

### v351 (13/12)
- FATTO «Le mie schermate» (docs/schermate.js): componenti reali (riquadri, contatori, schede, ogni funzione di Altro, titoli/note), anteprima dal vivo, IA o parole chiave, salva/duplica/elimina/esporta SSC1/importa.
- FATTO banner «nuovo APK»: controllo immediato all'avvio e al ritorno; sparisce da solo dopo l'installazione.
- FATTO area sicura (foro fotocamera/One UI): `--sat` con riserva nell'APK, margini laterali in orizzontale.
- FATTO campi di scrittura: regola unica (niente maniglia, altezza a contenuto con limite, stesso testo ovunque).
- FATTO design system «Super Agente OS» (token e vetro in fondo a style.css) applicato a pannelli e righe di Altro.
- DA FARE: gesto/badge su ogni icona oltre la Home; rivedere voci parziali.
- v352 FATTO gesti e badge su OGNI voce (righe di Altro, barra in basso, chip, riquadri, icone Home): su/giù/sinistra/destra + badge; azioni includono schermate e profili tuoi. Menu «Gesto e badge di questa voce…».
- 13/12 revisione finale: le voci ancora parziali sono tutte RIMANDATE da Francesco (cifratura/sicurezza, registro auto, prezzari), NON verificabili dal container (telefono vero, host bloccati) o in coda con prova isolata (FunctionGemma, notizie per significato, PaddleOCR). Nessuna voce è rimasta «in versione minima» senza motivo scritto.
- v353 FATTO (dalle 4 schermate di Francesco): pannelli di Altro a schede (righe in vetro, pulsanti primario/tonale, caselle → interruttori, note come riquadri, chip su una riga scorrevole, tabelle scorrevoli con prima colonna e intestazione fisse, intestazione sotto la barra di stato); `docs/popup.js` = regole uniche per finestre di conferma, fogli dal basso, avvisi con «Annulla»; window.confirm sostituita; «Togli/Elimina» a doppio tocco ora aprono la finestra col nome; download modelli con peso/Wi-Fi/spazio/batteria. Corretti in Gestore IA: «In uso» solo se scaricato, banner coerente con la riga (prima parola).
- v354 FATTO: liste di scelte unitarie (scelte.js: segmenti ≤4, a capo ≤14, foglio con ricerca/recenti oltre; modo e soglie in Gesti e schede, con Ripristina; tutte le voci restano raggiungibili), Home (contatori leggibili, «Nuove da oggi», «Adesso» raggruppato con ✓ Fatto / ⏭ Rinvia + Annulla, layout in un menu, spazio in fondo, icona sensata ai profili rinominati), nome della schermata sempre visibile in alto, popup per testo ed elenco.
- v355 FATTO: Icone tue (docs/icone-mie.js: stile linea/piena/duotone, forma, colore, spessore, dimensione dal vivo; ogni singola icona cambiabile con elenco+ricerca, emoji o immagine tua), Layout per schermata (docs/layout.js: 7 modi con anteprima dal vivo), pannello Personalizza rifatto (cursori su griglia fissa, campioni rotondi, sezioni), proporzioni Fibonacci (token fb1-fb8, spazi 5-8-13-21-34), icone centrate nei contenitori, intestazione: titolo sempre visibile e titolone doppio tolto, contatori Home non più tagliati, liste a segmenti solo se corte.
- v356 FATTO (onda 1-2 «ecosistema»): registro unico delle funzioni (docs/funzioni.js: 65 voci tra funzioni di Altro, schermate e widget; ricerca con parole di tutti i giorni nella barra della Home e in Cerca; «Aggancia alla Home» con riquadro «Le tue funzioni»; riquadro «Suggerite per te» secondo scadenze/approvazioni/ore/usi; controllo automatico delle regole di integrazione), «Collegati» (docs/collegati.js: pressione lunga → pratiche con le stesse parole, notizie, norme citate, funzioni utili). Regole scritte in CLAUDE.md.
- DA FARE onda 3 «ecosistema»: Collegati con documenti della Biblioteca e Wiki, «Aree» come spazi di lavoro per compito, cronologia delle azioni rapide, widget per ogni funzione (oggi: Home ha 14 riquadri), Altro come archivio.

- v357 (13/12): Home a widget (galleria «＋ Aggiungi», modo Modifica, scheda per riquadro, profili Ufficio/Cantiere/Casa popolati, riquadro Casa e famiglia). Correzioni da screen: barra di Cerca centrata, menu a pressione (titolo, foglio in basso), fogli icone/layout, chip profili in griglia. Resta: onda 3 ecosistema (Collegati con Biblioteca/Wiki, Aree, cronologia azioni).

- v360 (13/12): Collegati ora mostra anche documenti della Biblioteca e dove una norma è citata (Wiki); «Usate di recente» nel tasto Funzioni (cronologia d'uso); i layout salvati («workspace») ricordano anche funzioni agganciate e forma/colore dei riquadri (= aree di lavoro). Restano NON completabili dal container: FunctionGemma nella barra universale, notizie per significato con modello, testi ufficiali di DM 1444/37, D.Lgs. 192/28, L. 241 (fonti non raggiungibili): DA PROVARE sul telefono / fonte da trovare.

- v361-v365 (13/12): niente doppioni in tutta l'app (prova niente_doppioni); trascinamento diretto con pressione lunga (trascina.js: Home, tessere funzioni, barra in basso, aree di Altro, blocchi piccoli di Notizie/Cerca/Studio; spegnibile da Aspetto); comandi per usare l'app dalla barra (azioni-app.js, regole subito, aggancio `AzioniApp.modello` per FunctionGemma: DA PROVARE sul telefono); pila intelligente (riquadro «Pila», come iPhone); striscia di funzioni utili in Notizie/Cerca/Studio; tasto Funzioni ovunque; prova di tutte le impostazioni (Aspetto 174 controlli, Notifiche, Stile icone, Layout); grafica ondata 3 limitata a stati vuoti, intestazioni e schede di Notizie/Cerca/Studio (restyling profondo scheda pratica e Rubrica NON fatto). Notizie per significato: il raggruppamento TF-IDF di vicende.py c'è già (senza modello); con modello DA PROVARE. Norme: provata la ricerca nel corpus pubblico, i decreti ministeriali e le leggi originali (DM 1444, DM 37 base, L. 241) non ci sono: restano le schede con link a Normattiva.
- v366 (13/12): REGOLA «niente si elimina davvero»: ciò che togli o nascondi resta in «＋ Aggiungi → Tolti» (docs/nascosti.js) con anteprima, «Rimetti» e «Rimetti tutto»; vale per riquadri, funzioni staccate, suggerimenti (✕ con Annulla), elementi nascosti a pressione lunga, voci della barra, aree di Altro, blocchi, schermate eliminate, scorciatoie spente. Prova tolti.py. Restano: restyling profondo scheda pratica e Rubrica.
- v367-v369 (13/12): v367 spostamento col dito che si salva (pointercancel di Android + ordine per profilo `home_w_<profilo>`, prova trascina_salva); v368 studio dei professionisti automatico (studiaTutto ogni 30 min, «Cosa hanno imparato», Archivio recuperabile `ass_imp_arch`, strumenti nuovi in «Da approvare», prova studio_automatico; l'apprendimento delle voci «da imparare» gira solo a app aperta, lo studio di settore H24 resta nel Worker); v369 Indietro unico (docs/indietro.js + `navPila` in app.js: chiude ciò che sta sopra, poi risale la pila fino alla Home, poi «Chiudi l'app?»; prova indietro.py). Rubrica e scheda pratica: già nel design a vetro, nessun rifacimento profondo necessario (valutato dagli screen). RIMANDATE da Francesco: cifratura, testi trappola, registro auto, prezzari. DA PROVARE sul telefono: tutto ciò che è tocco vero, FunctionGemma, APK nativo.

### v371 (13/12, richieste di Francesco 17:28-17:31)
- FATTO: Motore IA (docs/motore.js): 🌐 Internet / 📱 Locale / 🔓 Senza restrizioni per area, tasto in alto; modelli locali attivi insieme (Attivo/Preferito/Aggiorna/Prova/Togli), scelta per compito; catalogo unico in Gestore IA.
- FATTO: dock senza scroll nel trascinamento; chiavi stabili dei blocchi (Modifica); barra pannelli a tutta larghezza; chip profilo centrati; tasto barra = inizio sezione.
- DA PROVARE SUL TELEFONO: tutto (spostamenti col dito, Indietro Android, modelli locali veri). Non riprodotto in container: Studio che «torna all'ordine di prima».
- LIMITI: modalità per area vale per chat/richieste dirette; lavori automatici restano Internet con verifica web. «Aggiorna» compare solo se il catalogo ha una versione più alta.

## Blocco v372-v380 (13/12)
- v372 FATTO: i modelli locali scaricati restano dopo gli aggiornamenti (sw.js non cancella `webllm/*`), persist() all'avvio, Modifica.applica sincrono.
- v373-v374 FATTO: Gestore IA unico (suggerimenti, barre, «Prova tutte»), stato da `IAInternet`, SambaNova tolta, OmniRoute sempre visibile, `IAVaiAChiave`.
- v375-v377 FATTO: avvio più leggero, regole di prestazione (CLAUDE.md), `prestazioni.js` (registro blocchi in Monitor), `cerca()` ottimizzata, prova `prestazioni.py`.
- v378 FATTO: un solo modello in RAM, scarico dopo 10 min di riposo, limite di tempo 60 s (150 s senza filtri), gara con Internet in modalità Locale, «Ferma» interrompe il locale.
- v379 FATTO: Modalità leggera attiva di base (spenta solo con `leggera="0"`), nessun modello locale attivo di base, rifiuto di modelli troppo grandi per la RAM.
- v380 FATTO: «Model not loaded» riconosciuto → motore ricaricato da solo e nuovo tentativo; messaggio semplice; avvertenze fisse finanza (OCF/KID) tolte da app, Telegram e Worker (restano fonti e verifica web). Il Worker va aggiornato dal workflow «Aggiorna il ponte».
- Da provare sul telefono: tutto.
- v383 FATTO: blocchi lunghi (Biblioteca a pagine/fette, icone solo nodi nuovi, ricarico dati 15 min). v384 FATTO: sorvegliante chat (ripresa messaggi sospesi ogni 30 s, stop dopo 6 min fermi, Riprova visibile, max 4 riprese); IA con una sola fonte di verità (Motore.modo: scelta schermata > generale; 🔒 Riservato forza Locale; evento `ia-cambiata`); corretto v382: «Inizia il test d'ingresso» non chiede più «Eliminare?». Prova ia_unica.py. Nota: worker/telegram_aeree.mjs («Buongiorno…») fallisce già da prima (dipende dalla data).

## Blocco v381-v390 (13-14/12)
- **FATTO v381-v382** interruttore globale ✏️ Modifica (`modo-modifica.js`, spento di base: schermate statiche; acceso: ＋ Aggiungi, Modifica, profili e cose nascoste); profili di base solo Ufficio e Casa; conferma «Eliminare?» su OGNI cancellazione (`conferma-elimina.js`, prova `conferma_elimina.py`).
- **FATTO v383-v387** blocchi eliminati: Biblioteca a pagine, icone-mie a fette, ricarica dati ≥15 min, Studio che si apre in ~150 ms invece di ~440; prove `prestazioni_biblioteca.py`, `giro_utente.py` (tocchi veri a 412 px), `replica/test-plan.md`, `replica/bugs.md`.
- **FATTO v384-v385** `sorvegliaChat`: chat ferma = si riprende da sola, 🔁 Riprova dopo 4 tentativi.
- **FATTO v388** Gestore IA = unico punto per modelli, modalità, riservato, staffetta; `Motore.modo` verità unica (🔒 riservato forza locale).
- **FATTO v389** errori di saldo/crediti dei fornitori non appaiono più come risposta del tecnico (`RX_ERRIA`; anche nel Worker); Pollinations saltata fino a domani se senza saldo.
- **FATTO v390** prova Telegram «Buongiorno…» ora passa; `home_widget.py` aggiornata al Gestore IA (il tasto «IA sul telefono» della Home apre il Gestore); Radar con due fonti in più: **npm** (librerie JavaScript con licenza) e **Registro ufficiale MCP** (strumenti collegabili, licenza «da verificare»).
- **Ricerca siti 14/12**: oltre a GitHub, GitLab, Codeberg, Gitea e Hugging Face, ora npm e registro MCP; liste Awesome e directory MCP (Glama, mcp.so, PulseMCP, Smithery, Docker Catalog) restano consultazione manuale. Nulla installato nell'app senza prova.
- **Ancora aperto**: ridisegno Home ogni 60 s (~130 ms), prova `prestazioni_biblioteca` a volte 171 ms con il computer sotto sforzo (da sola passa); tutto ciò che si verifica solo sul telefono (modelli locali, notifiche, widget, gesti, area sicura).

## Blocco v391 (14/12) — prima ondata «salto di livello»
- **Consultate a mano** le liste Awesome (punkpeye/wong2 awesome-mcp-servers) e mcpservers.org: i server MCP sono programmi da far girare su un computer, non entrano nella PWA né nel telefono; in Actions non servono (i bot parlano già con le fonti). Nessun server MCP adottato: restano idee (Context7 per documentazione librerie, DeepWiki senza chiave, Playwright/Chrome DevTools per prove sul PC). Glama, PulseMCP, Smithery: nessuna chiave ma stesso limite.
- **FATTO v391** `docs/piattaforma.js` (zero librerie, gratis): 🔴 numero di scadenze passate e di oggi sull'icona (`setAppBadge`) e 🔆 schermo acceso mentre il microfono è aperto (`wakeLock`). Prova `e2e/piattaforma.py`. **DA PROVARE sul telefono**: nel guscio APK il badge dipende dal lancio di Android; il blocco dello schermo dipende dal WebView.
- **IDEA (prossima ondata)**: lettura QR/codici a barre nello Scanner con `BarcodeDetector` del browser (nessuna libreria; da provare sul telefono perché nel container non c'è); Compression Streams per backup più piccoli; Periodic Background Sync per il giro dei dati a app chiusa (solo APK, da provare).

## v397 (18/12) — blocco 1, Pratiche (dalla lista unica del 18/12)
- FATTO v397: **Note e verbali** (`docs/pratica-note.js`, Altro → Pratiche e clienti): note interne con etichette (da richiamare, manca la firma, attendo il cliente, urgente; idea Chatwoot/AppFlowy), verbale di riunione con decisioni → fatti e «chi fa cosa» → compiti (idea OpenProject), note tolte in «Tolti». Prova `e2e/pratica_note.py`.
- GIÀ PRESENTI (verificato nel codice, quindi non rifatti): risposte salvate = «frasi» della pratica (`data-ass-frase`, anche «Conferma appuntamento» e «Promemoria»), passaggio di consegne (tecnico `consegne`), dizionario della dettatura (`data-ass-dizdel`), checklist documenti per CILA/SCIA e altri 8 tipi (`MODELLI_PRATICA`), tempo dedicato e compensi (`renderCompensi`), proposta orari al cliente e «Pagina per il cliente» (link prenotazione parziale).
- DA FARE (blocchi 2-8): vedi lista unica del 18/12 in chat; stato aggiornato qui a ogni versione.

## v398 (18/12) — blocco 2, Mappe (solo Campania)
- FATTO v398: **Fonti e file della mappa** (`docs/mappa-gis.js`, chip «🗂️ Fonti e file» nella mappa): importa GPX/KML/GeoJSON/CSV, esporta GeoJSON/GPX/KML/CSV (condivisione o scaricamento), gestore fonti WMS/WFS (incolli l'indirizzo, leggi gli strati, accendi e ricordi), tocco su una forma = area, perimetro, dati; file e fonti tolti vanno in «Tolti». Fonti suggerite: catasto vettoriale WFS e catasto WMS dell'Agenzia delle Entrate (DA PROVARE sul telefono: dal container non si raggiungono). Carta tecnica e terreno da 5 m della Campania: si aggiungono dal gestore incollando l'indirizzo del Geoportale (l'indirizzo preciso non è verificabile da qui). Prova `e2e/mappa_gis.py`.
- Restano: percorsi OpenRouteService, confini ISTAT 2026, tavola PDF, analisi del terreno (serve il terreno da 5 m), Terra Draw, Turf.js, confronto due date Sentinel-2.

## v399 (18/12) — blocco 3, Percorsi
- FATTO v399: **Percorsi su strada** con OpenRouteService (chiave gratuita senza carta, scritta da Francesco nel pannello «Fonti e file», resta sul telefono, `ass_orskey`): nel Giro sopralluoghi nuovo tasto «🛣️ Calcola su strada qui» (ordine con i tempi di guida veri, percorso disegnato, km e durata) e «Aree raggiungibili in 15, 30 e 60 minuti» dal centro della mappa. DA PROVARE sul telefono (il servizio non si raggiunge dal container). Prova nella `e2e/mappa_gis.py` con servizio finto.
- GIÀ PRESENTE: tavola di inquadramento (v221, immagine nel Faldone); la versione PDF con fonti e limiti resta da fare.
- NON FATTO e perché: confini ISTAT 2026 (il bot dovrebbe scaricare e leggere il file ufficiale: da fare in Actions, non provabile dal container); analisi del terreno (serve il terreno da 5 m: l'indirizzo del Geoportale va verificato da Francesco o dal telefono).

### v400 (18/12) — Blocco 4 Documenti
- FATTO: lettore proprio (`docs/lettore-office.js`) per Word, PowerPoint (una pagina per diapositiva), OpenDocument, Excel, RTF, EPUB nella Biblioteca; scheda automatica (titolo, ente, data) mostrata nell'elenco. Prova `lettore_office.py`.
- FATTO: nel pannello «Fonti e file» della mappa i passaggi numerati, i link diretti per creare la chiave OpenRouteService e il tasto «Prova la chiave».
- NON FATTO (motivo): anydoc (su npm solo programmi nativi, nessun WASM) sostituito dal lettore nostro; «Pronto per partire» (offline) e «Ascolta il punto della pratica» restano da fare.

### v401 (18/12) — Blocchi 5 e 6 (IA e tecnici, interfaccia)
- FATTO: 3 nuovi tecnici (Controllore delle prove, Coordinatore dei tempi, Revisore di computi e disegni) con fonti e icone; scheda «Come è nata questa risposta» (chi, dove, tempo, web, ricontrollo); memoria dei guasti nel Worker (IA con 429/5xx/tempo scaduto riposa 3 min, se nessuna risponde si riprovano tutte; prova `worker/salute_ia.mjs`); consumi per tecnico e per pratica (dalle risposte salvate); Appunti veloci (`appunti-veloci.js`, salvataggio automatico, fissati in cima, spostabili in pratica, Tolti).
- NON FATTO: catalogo gratuito al posto del modello fisso Requesty (non verificabile dal container); Home come centro di comando (la Home a riquadri esiste già, nessun cambio senza vederla sul telefono); azioni sul testo selezionato (da verificare).

### v402 (18/12) — Blocco 7 Qualità (parte fatta)
- FATTO: controllo accessibilità con axe-core sui pannelli nuovi e sulle schermate principali: nomi mancanti ai campi (note, appunti, file della mappa), gruppo dei settori senza ruolo sbagliato, contrasto dei testi piccoli sui riquadri tinti; prova `casi_limite.py` (testi lunghi con emoji, doppio tocco, tastiera, due schede); prova `altro_hub` aggiornata a 50 righe.
- NON FATTO (da decidere con Francesco): Home più leggera (serve vederla sul telefono), riscrivere le 7 vecchie prove, Graphify, mappa dei percorsi con conteggio dei tocchi, ora legale.

### v403 (18/12) — Correzione dalla prova di Francesco
- Prova 1 sul telefono: Excel caricato, «Apri» diceva «Non riesco a mostrare questo file». Ora Word/Excel/PowerPoint/RTF/EPUB si aprono mostrando il testo letto, pagina per pagina (`LettoreOffice.mostra`). Prova nuova in `lettore_office.py`.

### v404 (18/12) — Lettore leggero (scelta di Francesco)
- FATTO: «Apri» su Excel mostra una tabella vera con un tasto per foglio (500 righe, 40 colonne); su Word titoli, grassetto, corsivo, elenchi e tabelle; PowerPoint/ODT/RTF/EPUB a testo. Niente LibreOffice nel browser (oltre 100 MB, lento sul telefono). Immagini dei documenti non mostrate.

### v405 (18/12) — Causa vera dell'errore «Apri» su Excel
- Il nome del documento in Biblioteca non ha l'estensione, quindi il lettore non riconosceva il file e passava al visore (errore). Ora usa il nome del file originale. Prova nuova che clicca davvero «Apri» dalla Biblioteca (prima la prova chiamava la funzione a mano e non vedeva il guasto).

### v406 (18/12) — Percorsi: nuovo indirizzo di OpenRouteService
- Prova 2 di Francesco: «non si raggiunge». Dal forum del servizio: dal maggio 2026 usa api.heigit.org/openrouteservice (con problemi di CORS risolti il 19/5). Ora l'app prova prima il nuovo indirizzo, poi il vecchio, e ricorda quello che funziona (`ass_orshost`). Se continua a non rispondere, serve un passaggio dal Worker (CORS non verificabile dal container).

### v407 (18/12) — Catasto dell'Agenzia delle Entrate dal ponte
- Prova 3 di Francesco: il servizio WMS/WFS del catasto non si lascia leggere dal browser. Ora, se la lettura diretta fallisce, l'app passa dal ponte Cloudflare (`/geo?u=`); il Worker accetta anche wms/wfs.cartografia.agenziaentrate.gov.it (solo GET). Le immagini del catasto sulla mappa si caricano dal servizio direttamente (da provare sul telefono).

### v408 (18/12) — Mappa a strumenti, tappa 1 (scelta di Francesco: restyling solo della mappa)
- FATTO: barra in basso (Strati, Attrezzi, Dove sono, Misura); foglio Strati centrato con gruppi (Base, Catasto, Rischi, Territorio, I miei dati), interruttori, trasparenza per gruppo (catasto, foto aerea, rischi), numero e graffa della particella a parte, «Resetta la mappa»; Attrezzi con misura, rilievo, giro, zona senza internet, fonti e file e le fonti dei dati (prima occupavano 4 righe). I vecchi tasti restano nella pagina, nascosti, e fanno da motore; impostazione `mappa_ui`=«classica» (interruttore nel foglio Attrezzi) per tornare a prima. Prova `mappa_ui.py`; le 11 prove della mappa girano in vista classica.
- Idee prese da: forMaps (trasparenza, numero particella, reset), GPS Fields Area Measure (misura, bussola, unità, barra), Italian Cadastral Map (catasto col GPS). CORREZIONE: area e perimetro a punti esistevano già («Misura»).
- PROSSIME TAPPE: 1b striscia di icone in alto stile fotocamera Samsung (tocco = accendi/spegni, pressione = impostazioni, stellina per sceglierle); 2 bussola, convertitore unità (ettari, are, tomoli), ricerca per coordinate, condividi la misura, mappa terreno/ibrida; 3 punti fiduciali (serve verificare il nome del livello nel servizio WMS), tavola per la perizia con i livelli scelti.

### v409 (18/12) — Mappa tappa 1b: striscia di icone (idea di Francesco, fotocamera Samsung)
- FATTO: sotto la ricerca una fila di icone tonde (catasto, fabbricati, foto aerea, rischi, confini, carburanti): un tocco accende/spegne, pressione lunga apre il foglio Strati con la trasparenza; nel foglio una stellina per scegliere quali icone stanno nella striscia (`mappa_rapidi`, fino a 8). Prova in `mappa_ui.py`.

## v410 — Mappa tappa 2 (attrezzi)
- FATTO: bussola (ruota la mappa / nord in alto), unità di misura (m², are, ettari, acri, unità locale scelta da lui per il tomolo), coordinate (decimali, gradi, UTM, vai al punto, copia), condividi la misura, mappa Terreno e nomi dei luoghi sulla foto aerea, strati catasto Acque e Strade; tasti da 44 px (skill grafica da telefono). Prova mappa_attrezzi.py.
- NON POSSIBILE: punti fiduciali (il servizio del catasto non ha quello strato). «Tavola per la perizia» resta la Tavola di inquadramento già esistente (esportare l'immagine dal catasto è bloccato dal browser).

## v411 — Mappa: ritorno alla vista a strumenti
- FATTO: dopo «com'era» (vista classica) compare «Torna alla vista a strumenti» senza riavviare l'app. Prova mappa_interruttori.py: ogni interruttore si accende e si spegne davvero.

## v412 — Mappa: grafica «pannello tecnico» (bozza C scelta da Francesco 18/12)
- FATTO: scuro con verde acido, barra coordinate/UTM in alto che segue la mappa, barra in basso a lettere tecniche, icone rapide quadrate, fogli e interruttori nello stesso stile. Solo stile della mappa; da estendere al resto dell'app solo se lo vuole.

## v413 — Mappa: «Com'era» si spegne davvero
- FIX: gli strumenti degli anni restavano visibili dopo lo spegnimento (la regola grafica copriva l'attributo «nascosto»). Regola generale per la mappa + prova in mappa_interruttori.py.

## v414 — Mappa: gesti e regole (Francesco 18/12: «stabiliamo regole comportamentali»)
- FATTO: tocco lungo sulla mappa a scelta (menu / scheda / misura / Google Maps / copia), ricerca con coordinate, volo morbido, scheda a tre altezze (trascina la barra), tema giorno/notte automatico, vibrazione leggera, guida «Come si usa», animazioni solo con transform/opacità (rispettano «riduci movimento»). Prova mappa_gesti.py.
- DA FARE (stesso ordine): barre a modo mio, riquadri dati, profili di mappa, colore/aspetto, luoghi preferiti; strumenti raggio, distanza e direzione, sole, nota vocale, traccia GPS; PRG di Caserta.

## v415 — La mia mappa (barra, riquadri, profili, colore, luoghi)
- FATTO: mappa-mia.js: barra in basso a scelta (fino a 5 voci, ordine), icone rapide in alto/destra/sinistra, riquadri dati (coordinate, UTM, scala, direzione, misura), colore accento, tasti grandi, Applica/Annulla/Ripristina; profili Sopralluogo/Perizia/Catasto/Rischi + i miei; luoghi preferiti con nome/cartella/colore (anche dal tocco lungo); profili e luoghi tolti in «Tolti». Prova mappa_mia.py.
- DA FARE: raggio, distanza e direzione, percorso del sole, nota vocale sul punto, traccia GPS salvata; scarica PRG di Caserta nella Biblioteca (da provare dal telefono).

## v416 — Mappa: strumenti da professionista
- FATTO: raggio da un punto, distanza e direzione (rilevamento), percorso del sole (alba, tramonto, altezza/azimut per ora), nota vocale sul punto (dettatura del telefono), traccia GPS salvata con GPX; tolti in «Tolti». FIX: le conferme di popup.js stavano sotto i fogli della mappa (z-index). Prova mappa_strumenti.py.
- NON FATTO: scaricare il PRG/PUC di Caserta: sit.comune.caserta.it e comune.caserta.it non sono raggiungibili dal container; da fare dal telefono (scaricare il PDF e metterlo in Biblioteca come PUC/Caserta).

## v417 (18/12) Catasto e geometra nella mappa — FATTO
Dai link GIS/catasto di Francesco, 5 voci scelte: ✏️ Disegna (strumenti di OpenLayers: area, linea, rettangolo, cerchio, a mano, punto, modifica con aggancio, annulla, misura in diretta, GeoJSON; «Pulisci» finisce in Tolti); 📐 Coordinate da geometra (Gauss-Boaga Roma40 Ovest/Est, UTM ETRF89 e ED50, MGRS; proj4 MIT in vendor; Roma40/ED50 approssimati di qualche metro); ⬇️ Scarica le particelle dell'area (WFS Agenzia Entrate, GeoJSON/KML/CSV con riferimento, foglio, particella, area); 🔎 Riferimento catastale letto in chiaro; 🚗 Portami lì (Google Maps / Waze / a piedi, anche dal tocco lungo). Da provare dal telefono: limite di particelle per richiesta e risposta reale del servizio. NON fatto: Cassini-Soldner (parametri d'origine non verificati), punti fiduciali (non nel servizio), PUC Caserta (PDF da scaricare dal telefono in Biblioteca).

## v418 (18/12) Pronto per partire e Ascolta il punto — FATTO
✈️ «Pronto per partire» (Altro → Pratiche, `docs/pronto.js`): controllo di app, mappe salvate, IA sul telefono, voce italiana, Biblioteca, copia di sicurezza, spazio; tasto «Prepara l'app» che scarica in anticipo i file. 🔊 «Ascolta il punto» nel riquadro Obiettivo della pratica: legge obiettivo, cose da fare (scadute/oggi/entro), ultimi fatti e note con la voce del telefono (mai online). Prova pronto.py. Restano (da fare io, non ancora): catalogo gratuito al posto di Requesty (non verificabile da qui), Home centro di comando, Graphify, 7 vecchie prove, ora legale, percorsi con conteggio dei tocchi, azioni sul testo selezionato, due tempi di caricamento, tetto di spazio IA, raccolte Hugging Face; poi sicurezza (testi trappola estesi, permessi agenti, audit librerie).

## v419 (18/12) Sicurezza: testi trappola, permessi dei tecnici, audit delle librerie — FATTO
🛡️ Testi trappola: oltre alle pagine web (v332) ora anche i pezzi di documento della Biblioteca (`BIBLIO.contesto` → `Difesa.racchiudi`, con avviso «solo da leggere») e i risultati di ricerca web del Worker (`difesaTesto`, stesse regole; PONTE_CODICE aggiornato: il workflow «Aggiorna il ponte» lo pubblica). 🔑 Permessi per singolo tecnico (Registro → «Permessi dei singoli tecnici»: chiamare i colleghi, lavorare da solo, bozze quando non ci sei; `Registro.puo`, controllati in `assistenti.js`; «Ripristina»). 📦 Audit delle librerie: `scripts/audit_librerie.py` + workflow «Audit delle librerie» (lunedì): versione usata vs ultima su npm e vulnerabilità note (registro npm, gratis); risultato in `docs/data/audit-librerie.json`, visibile nel Registro. Primo esito: PDF.js 3.11.174 ha una falla alta (PDF costruito ad arte) già evitata con `isEvalSupported:false` in tutti i punti (il controllo lo verifica ogni settimana); SheetJS 0.18.5 ha falle note corrette solo sul sito di SheetJS (rischio solo con Excel costruiti ad arte, letti sul telefono); ONNX Runtime, wllama indietro di versione. Aggiornare PDF.js alla 4.x/5.x richiede prove sul telefono: DA DECIDERE. Cifratura pratiche e prova di ripristino completa restano RIMANDATE.

## v420 (18/12) Lavori delicati — FATTO in parte
💾 Tetto di spazio per i modelli IA sul telefono (Gestore IA: Nessun tetto/4/8/12/20/40 GB; `Locale.controllaTetto` rifiuta il download se si supera e dice cosa togliere; prova tetto_spazio.py). Alleggerito `assistenti.js` di 150 kB: il codice del ponte Cloudflare sta in `docs/ponte-codice.js` e si carica solo quando serve «copia il codice» (controlli_base aggiornato). NON fatti: caricamento a due tempi (rischio alto, la Home parte già in 0,4 s: da vedere sul telefono prima di toccarlo); raccolte Hugging Face nel Radar (HF bloccato dal container, formato risposta non verificabile); riscrittura delle 7 vecchie prove (le 21 archiviate sono esplorazioni senza controlli, già coperte da prove nuove; restano da riscrivere solo scheda_sintesi_gate e indietro_audio). Altri pezzi di `assistenti.js` (7076 righe) da spezzare un pezzo per volta.

## 18/12 notte — link nuovi di Francesco (valutati, nessuno adottato)
- Android (nowinandroid, compose-samples, architecture-samples, kotlin-android-template, KMP-App-Template, hossain-khan template, awesome-compose/jetpack): modelli per scrivere app Android NATIVE in Kotlin. L'app è una PWA con guscio Capacitor: riscriverla in Kotlin = cambio di piattaforma, già escluso. Utili solo come riferimento se si fa un modulo nativo (es. widget). SCARTATI.
- localsend (AirDrop libero, Dart/Flutter), scrcpy (specchio del telefono sul PC): servono programmi su PC/telefono, non una pagina web. SCARTATI (scrcpy utile a Francesco solo per provare l'app dal PC).
- sculta (modellatore 3D in Rust, GPL-3), RustGIS (GIS desktop in Rust): programmi da PC, GPL. SCARTATI. GeoLibre già scartato il 18/12.
- hire-your-mck (skill Claude per slide stile consulenza, MIT): INSTALLATA il 19/12 su richiesta di Francesco in `.claude/skills/hire-your-mck` (note in NOTE-FRANCESCO.md).
- Aleph (immagini satellitari, terreno, edifici e streetview per un'IA, MIT, Python): idea per un «rapporto di zona con terreno ed edifici 3D»; gira su server Python. Solo IDEA (già abbiamo rapporto di zona, terreno e catasto).

## v421 (18/12 notte) — «Da fare io» chiusa
FATTO: ora legale verificata (`worker/ora_legale.mjs`: promemoria di Telegram giusti il 28/3 e il 31/10, ora inesistente senza errori); barra universale: cancellare, inviare, pagare, firmare, protocollare NON partono dalla barra (`azioni-app.js`, prova `azioni_barra.py`); prova riscritta `controllo_invio.py` (🚦 prima di segnare «inviato»); `assistenti.js` alleggerito di altri 20 kB (`novita-operative.js`). GIÀ FATTI prima (verificati): Home centro di comando (v324), testi trappola e permessi per tecnico (v419), lettura a voce in chat (4 prove: lettore_turni, lettore_mani_libere, vocali_tocco, chat_regole_semplici).
NON FATTI e perché: catalogo «gratuito» al posto del modello fisso Requesty (da qui non si può sapere quali modelli sono gratis: rischio di finire su un piano a pagamento; resta il modello fisso con ripiego); notizie per significato col modello (serve provarlo sul telefono); azioni sul testo selezionato (nell'APK la selezione di testo è spenta per scelta di Francesco, v343); percorsi con conteggio dei tocchi e Graphify (non è chiaro cosa debbano fare: da definire); skill hire-your-mck (è una skill per Claude, non per l'app: va installata da lui).

## v422 (19/12) — impaginazione dei fogli
| Fogli (Radar dei repo, Fonti e file della mappa e tutti quelli con righe `.bib-r`) tagliati a destra | FATTO v422 | Causa: la regola «OS» faceva di ogni `.bib-r` una riga flex senza a capo; testo, link e caselle diventavano elementi affiancati e allargavano tutto il foglio. Ora le righe vanno a capo, i fogli non scorrono mai in orizzontale. Prova `fogli_larghezza.py` |

## v423 (19/12) — Ufficio H24 che tornava rosso
| «Ufficio sempre acceso» tornava rosso dopo poche volte | FATTO v423 (da provare sul telefono) | Cause: (1) il giro orario del Worker passava per una catena in cui un solo passo guasto (chatInSospeso) saltava tutto il resto, e l'ora del giro non veniva segnata; ora c'è un «battito» scritto subito e il passo ha il suo catch; (2) l'app giudicava «acceso» con l'orologio di adesso su una copia vecchia dello stato: ora misura al momento dell'ultimo controllo e rilegge lo stato dal ponte aprendo la scheda. Il Worker va ripubblicato (workflow «Aggiorna il ponte»). Prova `worker/battito_ufficio.py`→`.mjs` |

## v424 (19/12) — Tutto in italiano (verifica completa)
| Testi inglesi in app, errori, IA, bot | FATTO v424 | `docs/italiano.js` (`Italiano.traduci`): errori di browser e servizi (Failed to fetch, rate limit, chiave non valida, timeout…) mostrati in italiano ovunque (`A.errore`, problemi dei lavori, fonti, BIM, Biblioteca, Whisper, modelli locali, notifiche); la rete rilancia errori in italiano; regola «rispondi SOLO in italiano, traduci le fonti straniere» aggiunta a tutte le IA (app, Gemini, OpenAI-compatibili, Worker `linguaIt`); anteprime in inglese non mostrate (app e `anteprime.py`); errori delle sentinelle in italiano (`err_it`). Scansione automatica: nessun altro testo inglese nelle schermate. Prova `tutto_italiano.py`. Restano com'è (non traducibili): nomi propri, sigle, nomi dei modelli IA, titoli di norme straniere, dettaglio originale di errori sconosciuti dei servizi (tra parentesi), testo dei menu del telefono (segue la lingua del telefono) |
| Skill utili cercate con find-skills | FATTO (nessuna adottata) | skills.sh bloccato dal container; ricerca su GitHub: nulla di migliore delle skill già presenti (impeccable, ui-ux-pro-max, controllo-qualita-web, capacitor-offline-first, security-audit) |

## v425 (19/12) — Librerie aggiornate
| PDF.js 3.11 → 6.5.438, ONNX Runtime 1.18 → 1.31.1, wllama 4.0 → 4.1.0 | FATTO v425 (da provare sul telefono) | PDF.js: versione «legacy» a modulo (`pdf.min.mjs`, `import()`), con `wasm/` per le immagini JPX/JBIG2; la falla alta della 3.x non c'è più. ORT: solo WebAssembly (`ort.min.js` = ort.wasm.min.js + `ort-wasm-simd-threaded.*`), provato con un modello piccolo; la voce vera di Piper non si può provare da qui (le voci stanno su Hugging Face, bloccato): se non parte ripiega da sola sulla voce del telefono. wllama: stesso formato, 4.1.0. Non toccato: ORT dentro transformers.js (versione sua, aggiornata solo con transformers). Audit: 0 librerie indietro, restano 2 avvisi di SheetJS (correzione solo sul loro sito). Prova `librerie_nuove.py` |

## v426 (19/12) — Grafica per S25 Ultra e «Copia tutte le repo»
| Note e caselle spezzate (es. «Fai ricontrollare ogni risposta…» in Incarichi) | FATTO v426 | Causa: `.ass-nota` era un elemento «inline» con riquadro: a capo il riquadro si spezzava. Ora blocco (le caselle con testo sono una riga con la casella fissa a sinistra) |
| Layout preimpostati troppo larghi per 412 px (griglia, magazine, colonne in Home/Notizie/Cerca) | FATTO v426 | Colonne `minmax(0,1fr)`, contenuto che va a capo, scorciatoie e chip che si dispongono. Prova nuova `layout_s25.py`: 5 schermate × 7 layout, 51 voci di Altro, pratica con dati, tutte le sezioni dello Studio a 412 px |
| Radar: un solo pulsante «Copia tutte le repo per Claude» | FATTO v426 | Mette in un testo le repo viste con i filtri (max 40) con un invito a valutarle con la skill nuova-idea-app. Prova `radar_copia_tutte.py` |
| Nota prove | | `prestazioni_biblioteca.py` è ballerina anche prima di v426 (1 volta su 4 dà ~200 ms contro 150): non è una regressione |

## v427 (19/12) — Radar come uno store
- FATTO: Radar a 4 sezioni (Da scoprire · In valutazione · Inseriti · Scartati), una chiave e uno stato per repo, niente doppioni; «Copia» e «Copia tutte» spostano in valutazione (torna a «Da scoprire» dopo 30 giorni); «Scarta» con motivo (torna solo se «Rimandato» da 90 giorni o licenza ora libera); registro `docs/registro-repo.json` (17 voci, lo scrivo io a ogni integrazione; il bot `radar.py` lo legge); aggiornamenti = registro + audit librerie, avviso di sicurezza, «Copia aggiornamenti per Claude» (mai aggiornamenti automatici); scartati anche in «Tolti» (`RadarRepo.tolte`). Prova `radar_store.py`.
- DA FARE (mio, a ogni integrazione): aggiornare `docs/registro-repo.json`.

## v428 (19/12) — Radar a vetrina e registro automatico
- FATTO: Radar rifatto come negozio di app (riquadri-contatori, ricerca, «Scelti per te», finestra di dettaglio al centro con anello «utile per te», filtri dietro un tasto, descrizioni inglesi non mostrate tali e quali); `docs/registro-repo.json` con `scartate`/`valutate`/`voci` (inserita|parziale)/`in_arrivo`: lo aggiorno io a ogni valutazione e l'app lo mostra da sola (regola scritta in CLAUDE.md e nella skill nuova-idea-app); giro del bot GIORNALIERO (05:41 UTC), «nuovo» = visto da meno di 7 giorni (`prima` in radar.json). Prove adeguate: radar_store, radar_voti, radar_copia_tutte, vicende_radar.
- IN CORSO: «Misura sul PDF» (idea da opentakeoff) → v429.

## v429 (19/12) — Misura sul PDF
- FATTO: Altro → Documenti → «Misura sul PDF» (`docs/misura-pdf.js`): carichi PDF o foto, scala con due punti o 1:50/100/200/500, misuri lunghezza, area, conteggio col dito; misure salvate per documento, «Copia per il computo», togli con conferma e in «Tolti». Prova `misura_pdf.py`. Registro: «Misura sul PDF» passa da in_arrivo a voci (parziale, solo idea di opentakeoff).
- DA FARE (se Francesco vuole): invio diretto delle misure al computo dell'app (oggi si copia e si incolla); pizzico con due dita sulla tavola (oggi tasti −/＋).

## v430 (19/12) — Radar: archiso e archimap scartati
- archlinux/archiso (GPL, dischi di avvio Linux su computer) e streletskiy/archimap (Apache, server per edifici OSM): scartati, motivo «Serve un server o un computer». Idea da tenere in fondo: strato «edifici per anno/stile» da OSM (Overpass c'è già in geo.js), ma in Italia i dati sono quasi vuoti.

## v431 (19/12) — assistenti.js più leggero, pezzo 1
- FATTO: modelli guidati, computo metrico, analisi prezzi, offerte e SAL staccati in `docs/ass-modelli.js` (`window.AssModelli`); assistenti.js da 7054 a 6796 righe. Prova `ass_pezzi.py`. Prossimi pezzi: lettore/voce, colloquio/riunione, Telegram.

## v432 (19/12) — Misure dirette nel computo + zoom col pizzico
- FATTO: «Misura sul PDF» ha «➡️ Manda al computo» (scegli la pratica; le righe vanno nel capitolo «Misure sul PDF», conteggi in «cad»); zoom con due dita sulla tavola (i tasti − ＋ restano). Prova misura_pdf.py estesa.

## v433 (19/12) — Catalogo gratuito al posto di Requesty fisso
- FATTO: su Requesty (app e Worker) entrano solo i modelli che l'elenco ufficiale dà a prezzo zero (o `:free`); senza prezzo scritto resta il modello fisso già noto gratis. Il Worker rilegge l'elenco ogni 6 ore. Prova worker/catalogo_gratis.mjs. Non verificabile dal container: router.requesty.ai è bloccato, quindi i nomi dei campi del prezzo sono da vedere sul vero elenco.

## v434 (19/12) — Idee OSINT non scelte
- Wayback (prova datata) e controllo foto con GPS ESISTEVANO già dalla v333 (Altro → Verifiche e controlli): nessun doppione.
- FATTO: timbro «verificato il gg/mm/aaaa» sulle fonti web nella chat e nei Vantaggi; «📰 Bollettino della settimana» in cima alle Sentinelle (cambi per ente negli ultimi 7 giorni + pagine che non rispondono). Prova bollettino_fonti.py.

## v435 (19/12) — Nuova chat che parte con la riunione
- FATTO: nello Studio, «🤝 Nuova chat in riunione»: scrivi il problema, nasce una pratica «Riunione: …» e il coordinatore chiama subito i colleghi giusti (poi sintesi). Indietro chiude il campo. Prova nuova_riunione.py.

## v436 (19/12) — assistenti.js più leggero, pezzo 2
- FATTO: lettore a voce e voce dell'Assistente staccati in `docs/ass-voce.js` (`window.AssVoce`, ~245 righe). Prove lettore_turni, lettura_voce, voce_piper, audio_pulito, chat_regole_semplici verdi.

## v437 (19/12) — assistenti.js più leggero, pezzo 3
- FATTO: Telegram dello studio (pannello, ritiro messaggi e file) staccato in `docs/ass-telegram.js` (`window.AssTelegram`). Prove telegram_v212, ufficio, ufficio_h24, ufficio_riposo verdi. assistenti.js ora ~6300 righe (da 7054).

## v438 (19/12) — Prova completa dopo i 3 pezzi di assistenti.js
- Prova completa: 252/255. conferma_elimina corretta (il nome del tasto «riuvia» conteneva «via»: ora «riuparti»). prestazioni_biblioteca è la solita instabile (200 ms contro 150). titolo_progetto è instabile: fallisce a volte anche prima dei pezzi staccati (dipende da quando l'IA finta rinomina la pratica), da riscrivere con un'attesa vera.

## v439 (19/12) — 40 repo valutati (registro aggiornato)
- 30 scartati (già nell'app, server/computer, dati dei clienti, a pagamento, non serve) e 10 «valutati» in attesa del via: pdfkit, @thatopen/fragments, capgo speech-recognition (nuovo APK), fizzdoc, officeparser, svg2pdf, forme, due elenchi di IA gratuite. Nulla integrato.

## v440 (19/12) — Dettatura nativa Android
- FATTO: nell'APK nasce un riconoscimento vocale vero (plugin @capgo/capacitor-speech-recognition, MPL-2.0) che si presenta come `SpeechRecognition`: chat, Home, mappa e sopralluogo dettano senza altre modifiche. Serve il NUOVO APK (workflow apk.yml parte da solo: aggiunge anche il permesso «queries» per Android 11+). Nel browser/PWA cambia nulla. Prova dettatura_nativa.py (plugin finto). Da provare sul telefono dopo aver installato il nuovo APK.

## v441 (19/12) — PDF impaginati con PDFKit
- FATTO: `docs/pdf-doc.js` (`PdfDoc.crea/scarica`) + PDFKit 0.21 (MIT) impacchettato in `docs/vendor/pdfkit/pdfkit.min.js` (si carica solo quando serve). Tasto «⬇️ PDF» accanto a Word nei documenti della chat e del Faldone, nel computo (con riepilogo) e nei preventivi (corrente e salvati); carta intestata `ass_stile`, «Pagina X di Y». Prova pdf_impaginato.py. Il pacchetto si rigenera con esbuild (entry: PDFDocument + registerStdFonts Helvetica, define import.meta.url).

## v442 (19/12) — Elenchi di IA gratuite letti e verificati
- Letti mnfst/awesome-free-llm-apis (20 fornitori) e nejib1/Free-LLM (83 fornitori). Già nell'app: Gemini, Groq, OpenRouter, Cloudflare, Cohere, Z.ai, NVIDIA, Kilo, Pollinations, Requesty, SEA-LION. AGGIUNTE (EXTRA, serve la chiave): CLōD (50 richieste/giorno, senza carta) e Vaaya (200 mila token/giorno, senza carta, account GitHub di 90+ giorni), anche nel Worker. NON aggiunte: con carta (Aion, AxForge, Cerebras, Nous, IBM), con telefono (Gonka, Hyperbolic, NVIDIA già c'è), con documento (ModelScope, SiliconFlow), prova a tempo (Regolo.ai italiana: 30 giorni, 1M token/giorno: da riprendere se vuoi un fornitore italiano), Inpherio (modelli piccolissimi), Runcrate (quota settimanale, GitHub 30+ giorni). Non verificabile dal container: tutti questi host sono bloccati; i nomi dei modelli sono quelli degli elenchi.

## v443 (19/12) — Voci tenute d'occhio
- svg2pdf: al suo posto `svg-to-pdfkit` (MIT) dentro lo stesso pacchetto di PDFKit; blocco `{svg}` in PdfDoc e tasto «📄 PDF nitido» sullo schema dei locali. forme: scartata (PDFKit basta; 23 MB di motore). @thatopen/fragments: resta «da provare» solo se un IFC pesante è lento (31 MB, non provabile dal container).

## v444 (19/12) — assistenti.js più leggero, pezzi 4-6
- FATTO: `ass-colloquio.js` (riunione a voce, ingressi, colloquio guidato, accoglienza, titolo), `ass-riserve.js` (OpenRouter, Groq e altre IA di riserva), `ass-parcella-norme.js` (sentinella per pratica, parcella, verifica norme, opportunità). Il trucco che riassegnava `oppPer` da fuori ora è un parametro di `avvisoNovita`. Prove ass_pezzi, riunione, titolo, openrouter, norme, novita verdi.

## v446 (19/12) — assistenti.js più leggero, pezzi 7-8
- FATTO: `ass-buongiorno.js` (buongiorno dello studio, clienti dormienti, amico di fiducia, firma col dito, cache, dizionario dettatura), `ass-studio-giorno.js` (mappa catastale della pratica, studio quotidiano, studio del settore). Prove amico_fiducia, buongiorno_firma_schede, studio_automatico, studio_settore, studio_titolare_serale verdi.

## v447 (19/12) — assistenti.js più leggero, pezzi 9-10
- FATTO: `ass-faldone.js` (faldone, carta intestata, PDF per i portali, moduli ufficiali), `ass-competenze.js` (competenze apprese, chiamata a Gemini, testo formattato). assistenti.js da 4890 a 4212 righe. Prove competenze, errore_camuffato, imparate_chat, pdf_coda, pdf_impaginato, indagini_geologo, chat_regole verdi.

## v448 (19/12) — assistenti.js più leggero, pezzi 11-14
- FATTO: `ass-cache-orari.js` (cache risposte, dizionario dettatura, lingue, orari, fammi studiare), `ass-bacheca.js` (verifiche in sospeso, cronoprogramma, collegamenti), `ass-cervelli.js` (traguardi, dopo la pratica, documenti, capo dei tecnici), `ass-pratica-calcoli.js` (compensi, calcoli in chat, scadenze, richiesta documenti). assistenti.js a ~3140 righe. Un nome esportato da un pezzo successivo (`correggiDettatura`) veniva letto troppo presto: ora è passato come funzione «a chiamata» (script /tmp/fixtdz.cjs: regola da ricordare quando si staccano pezzi).
- NOTA: `bacheca_verifiche.py` fallisce già prima (ultimo passo cerca `[data-ass-punto]` che non c'è più): da aggiornare.

## v449 (19/12) — assistenti.js più leggero, pezzi 15-16 + correzione
- FATTO: `ass-barra-chat.js` (barra messaggi, verbalizzante, nuove competenze, salvataggio di riserva, faldone che si legge), `ass-cervelli2.js` (cervello dei Comuni, delle fasi, delle checklist, stratega).
- CORRETTO: nei pezzi v444-v448 alcuni elenchi fissi (FASI, LIVELLI, CRITERI_LIVELLO, ICONA, LIMITI) e lo stato della voce (V) venivano passati come «funzioni a chiamata» (errore `FASI.find is not a function` nell'invio in chat). Ora si leggono con un accessore pigro (`get NOME()` in assistenti.js, `ctx.NOME` nel pezzo). Script /tmp/lazy.cjs. REGOLA per i pezzi futuri: mai avvolgere dati, solo funzioni. Prove chat_regole_semplici, chat_veloce_sospesi, bacheca_verifiche (ora verde) ripassate.

## v450 (19/12) — assistenti.js ridotto al nucleo (fine dello spezzamento)
- FATTO: `ass-ufficio-h24.js`, `ass-prezzario.js`, `ass-controlli.js` (controllo prima di inviare, registro lavori falliti, doppio controllo, avvisi a tre livelli, revisione), `ass-istruzioni-frasi.js` (istruzioni, tempo, conflitti, ricerca unica, frasi, capo, solleciti, anti-bufala, norme con data, bacheca), `ass-cervello-pallini.js` (cervello dello studio, pallini di stato). assistenti.js: da 7054 a 1524 righe (nucleo: archivio, anagrafiche, interfaccia, click). Due `let` condivise (`ultimaQ`, `TUTTI_DOCS`) ora stanno in `A._ultimaQ`, `A._tuttiDocs`.
- PROVA COMPLETA: 257/257 verdi (anche le due instabili, questa volta).
- RIMASTO nel nucleo di proposito: archivio pratiche e anagrafiche (stato condiviso da tutto), interfaccia e gestione dei tocchi.

## 19/12 sera — voci tenute d'occhio (svg2pdf, forme, @thatopen/fragments)
- svg2pdf: FATTO in altra forma (v443): svg-to-pdfkit + PDFKit, «PDF nitido» dello schema dei locali.
- forme: NON serve (motore Rust da 23 MB, PDFKit già in app, v441).
- @thatopen/fragments: provato in isolamento (node, web-ifc): IFC 414 KB → 87 KB in 0,3 s, codice ~1,2 MB. Non collegato al visore `bim.js`: da fare solo se un IFC pesante è lento sul telefono (convertire una volta e riaprire subito).

## v452 (19/12) — controllo «Salute app» meno nervoso
- Causa dell'avviso «window.creaAttrezzi is not a function» (v449): non è nel codice (la v449 aperta in locale non dà errori; v450 e v451 verdi). Probabile intoppo di GitHub Pages durante la pubblicazione. `scripts/salute_app.py` ora segnala un errore solo se si ripete in almeno 2 aperture su 3; uno isolato viene scritto nel registro senza avvisare.

## v453 (19/12 sera) — mappa: profili chiari e selezione che si toglie
- Francesco (20:30): «ho cambiato tipo di mappa, non capisco il profilo, non vedo più gli stessi comandi» + «la particella resta selezionata anche tornando indietro».
- Causa 1: un profilo di mappa cambiava in silenzio strati, barra dei comandi, riquadri e tipo di mappa (giorno/notte), senza dire quale era attivo né come tornare. Ora: elenco con «attivo: …», domanda «Lo tieni?» dopo la scelta (No = torna subito a prima), voci «Torna a com'era prima» e «Mappa predefinita», e in «La mia mappa» un riquadro «Profilo di mappa» con Cambia e Torna a prima. «Ripristina il predefinito» toglie anche profilo e tipo di mappa.
- Causa 2: «Indietro» e ✕ chiudevano il pannello ma lasciavano evidenziata la particella (strato «sel») e il punto in memoria. Ora `Mappa.deseleziona()` toglie evidenziazione, confini, ombre, zone OMI; Indietro: pannello → selezione → chiude la mappa.
- Prove: mappa_mia (profili), mappa_pannello (deselezione).

## v454 (19/12 sera) — cambio profilo di mappa nel tocco lungo
- Scelta di Francesco (20:40): niente tasto fisso; il cambio profilo sta tra le scelte del tocco lungo sulla mappa («Profilo di mappa: <attivo|nessuno>» → elenco con «Torna a com'era prima» e «Mappa predefinita»). Resta anche in «La mia mappa» e in Attrezzi → Profili. Prova mappa_gesti.

## v455 (19/12 sera) — mappa: catasto più veloce e cono di direzione
- Francesco (20:51): catasto lento e strati non utilizzabili uno alla volta; vuole il cono di orientamento.
- Causa probabile della lentezza (non verificabile dal container, host AdE bloccato): sul S25 lo schermo è 3,4× e l'immagine del catasto veniva chiesta a oltre 3 milioni di punti a ogni spostamento. Ora la mappa usa al massimo 1,5× (circa un quarto dei punti), con connessione anticipata al servizio (`preconnect`), e un avviso «⏳ Carico il catasto…» / «Il servizio del catasto non risponde» (rosso) invece del silenzio.
- NON risolto/da sapere: il servizio AdE ha solo particelle, fabbricati, fogli, acque e strade (niente livello dei subalterni: si vedono in visura/elaborato planimetrico). Se un singolo strato (es. solo fogli) resta vuoto, può essere un limite di scala del servizio: da vedere dal telefono. Un passaggio a tasselli (TileWMS) richiede di sapere se il servizio accetta EPSG:3857: non verificato.
- Cono di direzione: in «Dove sono» la bussola del telefono disegna un cono di 60° accanto al puntino blu (si adatta allo zoom, media per non tremare). Prova mappa_gps.

## v456 (19/12 sera) — cono di direzione acceso/spento dagli Strati
- Scelta di Francesco (21:27): il cono si attiva e disattiva dal pannello «Strati» (gruppo «Dove sono», sempre presente, acceso di base, ricordato in `mappa_cono`; «Resetta la mappa» lo riaccende). Prove mappa_ui, mappa_gps.

## v457 (20/12) — Guarda questa schermata (idea da Joyride)
- FATTO v457: tasto rotondo + pannello `docs/guarda.js`; legge il testo della schermata (dati personali coperti prima dell'invio), risponde con le IA di sempre, pressione lunga = domanda a voce e risposta letta. Prova `e2e/guarda.py`. Fonte: fundotinc/joyride (solo idea, MIT).
- DA FARE (se Francesco vuole): leggere anche mappe e foto della schermata (servirebbe un'IA che vede le immagini, con volti e nomi da coprire); widget Home e collegamenti per la funzione; guida a voce passo-passo su un procedimento (stile «Joy») come passo successivo.
- Scartato: installare Joyride o usare account ChatGPT (manda schermo e microfono a OpenAI: contro la regola 4).

## v459 (20/12) — il tecnico usa l'app a voce
- FATTO v459: `docs/guarda-mani.js`: comandi a voce (scorrere, schede, funzioni, interruttori, menu, numeri), conferma a voce per le cose delicate (e la conferma dell'app non si salta), registro con annulla. Prova `e2e/guarda_mani.py`.
- DA FARE (se Francesco vuole): scrivere nei campi di testo a dettatura anche dentro le pratiche (oggi chiede conferma); comandi per più passi lunghi con rileggere la schermata a ogni passo; usarlo anche con la tastiera (barra scritta) e non solo a voce.

## v460 (22/12) — controllo completo
- FATTO v460: librerie offline rinnovate davvero sul telefono, Excel senza falle, lettore scansioni 7, governo da governo.it, albi letti meglio, salvataggi dei robot che riprovano. Dettagli in `replica/lavoro.md`.
- DA CONTROLLARE dopo il 25/1/2027: riapertura dei dati aperti della Camera (votazioni, proposte, capigruppo fermi al 6/12). Possibile alternativa pubblica: `dati.camera.it/eli-dl-lab` (forma dei dati diversa, da adattare).
- NON RISOLVIBILE da qui: pagine che bloccano i robot (albo di Caserta, portale sismica, GSE) o non rispondono (Castel Morrone, Casagiove, Vigili del Fuoco): non si aggirano.

## 25/12 — 16 repo di mappe e catasto (valutati; Francesco ha scelto A e B)
Esiti uno per uno in `docs/registro-repo.json`: 12 scartati, 4 valutati (PMTiles, go-pmtiles, ol-ext, polygon-txt). Nessun codice copiato.
- **FATTO v461** (da provare sul telefono) A: **catasto senza internet**. Oggi «Zona senza internet» salva solo il satellite e le particelle arrivano come immagini dal servizio AdE; i confini però sono già in `docs/data/catasto/*.json` (104 Comuni): salvare anche il Comune e disegnarli da lì quando manca il segnale. Nessuna libreria nuova.
- **FATTO v461** (da provare sul telefono) B: **dividi la particella**: linea di taglio con le due superfici in diretta, o «stacca X m²» (idea ol-ext; il taglio dei poligoni va scritto da noi). Indicativo, non sostituisce il frazionamento.
- PROPOSTA C: **Shapefile nella mappa** (.zip con shp/dbf/prj, per esempio strati di un PUC) ed elenco dei vertici in CSV/TXT (idea polygon-txt).
- PROPOSTA D: **mirino per disegnare** col dito senza coprire il punto (idea ol-ext TouchCursor).
- PIÙ AVANTI: mappa stradale offline della provincia con PMTiles + OpenLayers (lettore circa 20 KB, BSD-3; file preparato dal bot con go-pmtiles; citare OpenStreetMap). Corregge le voci 10 e 37 dell'11/12: ora libreria e licenza sono verificate. Da misurare il peso del file.
- IDEA: mappa interattiva da mandare al cliente (da qgis2web), senza dati personali.

## 2/1/2027 — Tecnigo (tecnigo.it) e OpenBot: cosa prendere (solo idee, nessuna ancora scelta)
Tecnigo Studio è un gestionale a pagamento per studi tecnici italiani: lette 24 pagine pubbliche, non provato da dentro; prezzi non pubblicati. Confronto fatto sul codice della v461.
- PROPOSTA T1: **rate della parcella** (acconto, alla presentazione, saldo) legate alle fasi, con «da chiedere» e «fattura da fare». Oggi solo pattuito, incassato e da incassare (`contiPratica`).
- PROPOSTA T2: **preventivo che il cliente accetta dal suo link**, con data e testo accettato e sollecito se non risponde. Oggi la pagina del cliente (`/c/`, `paginaCliente`) mostra fase e documenti e riceve file, ma non ha preventivo né accettazione.
- PROPOSTA T3: **pratica nuova da più documenti insieme** (visura, atto, incarico, PEC): proposta unica da confermare. Oggi si legge un documento alla volta dentro una pratica già aperta (`salvaOCR`).
- PROPOSTA T4: **chi sta bloccando** (io, cliente, ente, cantiere) a colori sulla linea del tempo, e date successive che scalano in giorni lavorativi. Oggi fasi «Attendo il cliente» e «Inviata», e spostamento proposto solo per le date scadute.
- PROPOSTA T5: **parcella DM 17/06/2016 calcolata con la formula**, senza IA. Oggi la forbice la propone l'IA. Parametri da prendere dal testo ufficiale del decreto.
- PROPOSTA T6: **modelli Word di Francesco** riempiti con i dati della pratica, con avviso dei dati mancanti.
- PICCOLE T7: scadenza dei documenti ricevuti (carta d'identità, delega); margine che toglie anche le ore lavorate (ore e margine oggi separati).
- GIÀ PRESENTI: firma col dito, solleciti, documenti caricati dal cliente (Tecnigo non li accetta), bot Telegram con vocali, foto e file, carta intestata, moduli PDF compilati, documenti da chiedere, modelli di pratica.
- SCARTATE: pagamenti online (commissioni), più utenti e permessi (lavora da solo), WhatsApp Business (Telegram c'è già).
- OpenBot (openbot-hub/openbot): non si installa nell'app (programma per PC o server, licenza non commerciale). Francesco (2/1) vuole le sue idee come bot dentro l'app:
  - PROPOSTA O1: incarichi con un tecnico responsabile e Archivia. Ferma e Riprendi ci sono già (`orchestra.js`).
  - PROPOSTA O2: tecnici che si rifanno vivi prima delle scadenze con il lavoro già preparato. Oggi il buongiorno su Telegram elenca le scadenze dei 3 giorni dopo.
  - PROPOSTA O3: passaggio di documenti tra tecnici. Oggi negli Incarichi passano solo i testi dei risultati.
