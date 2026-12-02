# Giro di controllo con le 11 skill — v138 → v139 (2/12/2026)

| Skill | Cosa ho guardato | Esito |
| --- | --- | --- |
| replica-recon | funzioni v133–v138 (Faldone, scaletta, carta intestata, strumenti, 14 idee dal ripasso dei link) | 24 righe aggiunte a features.csv |
| replica-architect | dati sul telefono (localStorage ~5 MB, documenti in IndexedDB), coda dei lavori | **versioni degli elaborati fino a 10 copie per documento** → ridotte a 5; **memoria usata** ora visibile nel pannello 📊 con avviso oltre il 70% |
| replica-design | schermate nuove in tema scuro a 412 px (Faldone, controllo prima di inviare, decisioni, compiti) | **campo «Nuovo compito» schiacciato** a una lettera → ora a tutta larghezza; testi al singolare («1 dato», «1 preparato», «manca 1 documento») |
| replica-build | 78 modelli, 77 guide, 45 calcolatori eseguiti con i valori di esempio, figure esistenti, link «…» delle guide | nessun errore; 6 «…» sono nomi di portali esterni, corretti |
| replica-backend | fonti automatiche dopo l'ultimo giro | **video YouTube e software gratuiti letti ma scartati** (titoli brevi o in inglese, pulizia dell'archivio) → fetch.py li tiene, titoli «FreeCAD: nuova versione …», esclusi alpha/beta/rc/nightly; Senato e Governo ok |
| replica-test | suite Playwright | 46 test verdi; +6 test in questa serie |
| replica-diff | parità con studi reali e strumenti visti nei link | tutte le 14 idee presenti; restano fuori di proposito: modelli IA sul computer (Colibri), app desktop (ArtCraft) |
| replica-entrepreneur | cosa manca a chi lo usa ogni giorno | proposte sotto |
| replica-brand | testi, nomi, privacy dichiarata | **la nota del sopralluogo diceva «foto solo sul telefono»** ma 🤖 Trova i difetti manda quella foto a Gemini → testo corretto, con consiglio su persone e targhe |
| replica-launch | installazione e funzionamento offline | pdf-lib si scarica al primo uso del «PDF per il portale» (poi resta in cache): serve internet la prima volta |
| replica-deploy | versioni allineate (sw, index, app), dimensione sito 20 MB, licenze vendor (Tesseract, pdf.js, pdf-lib MIT) | ok |

## Proposte (non ancora fatte)
1. Guida rapida al primo avvio: con tante funzioni, un giro di 5 schermate «cosa c'è dove».
2. Ricerca unica in tutto lo Studio (pratiche, faldoni, elaborati, clienti).
3. Spostare le versioni degli elaborati nella memoria dei documenti (IndexedDB) per non riempire quella delle chat.
