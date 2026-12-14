# Elenco unico da scegliere (14/12): mie idee + file «ricognizione completa» + cose rimaste da fare
Nulla di questo è stato installato o costruito. Francesco sceglie i numeri; poi si fa tutto in ondate con prove automatiche. Legenda: [T] telefono/PWA · [A] bot Actions · [W] Worker Cloudflare · [P] prova sul telefono vero.

## A. Dal file di Francesco (nuove e sensate)
1. **Scheda standard + esiti nel Radar** [A]: per ogni repo/MCP/skill il Radar compila le 16 domande del file (licenza, manutenzione, doppioni, Android…) ed emette INTEGRARE / ADATTARE / TESTARE / MONITORARE / SCARTARE. Estende le classi A-D che già ci sono.
2. **Più fonti nel Radar** [A]: SourceForge, SourceHut, cataloghi di skill; avvisi su release nuove e progetti abbandonati. (GitHub, GitLab, Codeberg, Gitea, Hugging Face, npm, registro MCP: già dentro.)
3. **Memoria con validità e provenienza** [T]: ogni fatto/appunto marcato «aggiornato / superato / provvisorio / da verificare» e con la fonte. Oggi lo fanno solo i «fatti» (v238) e gli strati delle pratiche; si estende a tutto. Idea presa da Graphiti, senza installarlo.
4. **Processi lunghi ripresi da soli** [W]: valutare Cloudflare Workflows (piano gratuito) per i lavori H24 che si interrompono. Il Worker ha già il giro ogni 5 minuti e il registro; da verificare limiti gratuiti prima di costruire.
5. **PDF complessi letti meglio sul server** [A]: Docling / MarkItDown / OCRmyPDF in un lavoro di GitHub per tabelle, timbri e layout, con il risultato che torna nella Biblioteca. Licenze permissive; gratis.
6. **Percorso dei sopralluoghi** [T]: ordine delle visite della giornata con percorso (OSRM/Valhalla pubblici, con limiti); si aggancia a mappa e Agenda.
7. **Grafici per il Polso e la finanza** [T]: Apache ECharts al posto dei grafici fatti a mano (~1 MB, solo se scaricato quando serve).
8. **Skill dinamiche** [T]: i tecnici ricevono competenze caricabili in formato SKILL.md (standard Agent Skills), scrivibili da Francesco, con prova.
9. **Livello di verifica più forte** [T]: oltre al controllore con IA diversa, controllo automatico dei risultati (cifre, date, citazioni) prima di mostrare.
10. **Veicoli (OBD)** [T][P]: lettura codici guasto con Web Bluetooth e adattatore ELM327 dal browser di Android; storico veicolo. Il registro auto era rimandato da te.
11. **Importazione portafoglio** [T]: CSV da banca/broker, patrimonio e spese (idee Ghostfolio/Wealthfolio/Firefly). Solo informativo.
12. **Dipendenze e timeline nelle attività** [T]: Gantt semplice nella pianificazione (idea Plane/OpenProject).
13. **Runner in background Capacitor** [P]: solo APK; Android lo limita, quindi solo per cose leggere.
14. **Ordine del file (Fasi A-G)**: già in gran parte coperto da Incarichi/orchestra, Telegram, H24, Catalogo strumenti, Wiki, Cantiere. Da fare è solo la «matrice integrazioni» (voce 1).

## B. Dalla mia ricerca (repo da scegliere)
15. **normattiva_2_md** (MIT) [A]: leggi italiane in testo pulito per il bot delle norme.
16. **italian-laws-history** (MIT) [A]: ogni modifica di legge con la data; copre anche L. 241/90 e DM che mancano.
17. **API Normattiva** (via registro MCP) [A]: indirizzi da usare nel bot, senza server MCP.
18. **pdfme** (MIT) [T]: editor dei modelli per compilare CILA/SCIA.
19. **SimplePDF** (MIT) [T]: testo, spunte, firme sui moduli dei Comuni.
20. **pdfkit / Forme** (MIT) [T]: preventivi e relazioni con impaginazione migliore.
21. **Elenchi di IA gratuite** (awesome-free-llm-apis, Free-LLM) [A]: il Radar li legge e propone fornitori nuovi alla staffetta.
22. **Gemma 4 E2B con visione** [T][P]: leggere foto di documenti sul S25.
23. **web-ifc** (MPL-2.0) [T]: lettura IFC più veloce; licenza da valutare.
24. **Terra Draw** (MIT) [T]: disegnare aree e misure sulla mappa.
25. **MiniSearch** (MIT) [T]: ricerca che perdona gli errori di battitura.
26. **QR e codici a barre** nello Scanner [T][P], senza libreria.
27. **Giro dati ad app chiusa + backup più piccoli** [T][P] (solo APK).
28. **Skill di sicurezza** (Trail of Bits, OWASP) e **Design Auditor** (accessibilità) [C]: per chi costruisce; sicurezza a fine percorso.

## C. Cose rimaste da fare (dall'elenco vivo e dal file)
29. Zona climatica del bot (era vuota; controllare il giro di lunedì).
30. Regole H24 nel Worker anche con app chiusa.
31. Confronto tra due zone sulla mappa.
32. PDF inseriti direttamente nel report.
33. Misurazioni nel sopralluogo.
34. Raddrizzare le foto inclinate delle tabelle.
35. Riscrivere 7 vecchie prove e collegare i test del browser ai controlli automatici.
36. Esami settimanali dei modelli che alimentano il selettore.
37. FunctionGemma per le frasi libere (prima isolato sul telefono) [P].
38. Home che si ridisegna ogni 60 s con scatti di ~130 ms (alleggerire).
39. Notizie per significato con modello piccolo [P].
40. **Le 20 prove sul telefono vero** (cambio modello, Whisper offline, PDF lunghi, scanner, sopralluogo, Cantiere, widget, notifiche, Indietro, matita, trascinamento) [P] — tocca a te, a ondate.
41. Fonti ufficiali per DM 1444, DM 37, L. 241 (serve il testo da fonte autorizzata o le voci 16-17).
42. **Rimandate da te**: cifratura pratiche/backup, testi trappola, registro auto, listini prezzi, certificazioni (fine percorso).
43. Tue chiavi facoltative: Pollinations, Exa, Firecrawl.

## Non adatti (motivo)
Server MCP veri (servono un computer acceso: restano idee e fonte per le API), n8n/Kestra/Temporal/Windmill/Trigger.dev/Node-RED/Activepieces (server da tenere accesi, non gratuiti da casa), LangGraph/CrewAI/AutoGen/Mastra e simili (l'orchestratore c'è già e gira nel telefono), shadcn/React/Three Fiber (cambierebbero lo stack; regola: nessun framework nuovo), GeoServer/QGIS (PC), FreeCAD (PC), xeokit (AGPL), zornade/visura-api (AGPL, serve accesso SISTER), Playwright MCP/Crawlee (aggirano i blocchi: vietato), Kokoro/HeadTTS (solo inglese).
