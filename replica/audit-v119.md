# Giro di controllo con le 11 skill — v119 (1/12/2026)

| Skill | Cosa ho guardato | Esito |
| --- | --- | --- |
| replica-recon | funzioni v110–v118 (calcoli in chat, attrezzi, OCR, lettore, indietro, 5 competenze) | 14 righe aggiunte a features.csv |
| replica-architect | dati sul telefono, cache del service worker | **lettore OCR (8 MB) riscaricato a ogni versione** → ora cache separata, si scarica una volta |
| replica-design | giro di 19 schermate in tema chiaro e scuro a 412 px | **chat più larga dello schermo** con link lunghi → a capo; riga "Parla con" ok; "← Studio" su una riga |
| replica-build | controllo statico di 63 modelli, 62 guide, 32 calcolatori eseguiti con i valori di esempio | **figura "geologo" inesistente** in 3 punti → tolta; codice audio vecchio non usato → tolto |
| replica-backend | cosa arriva all'IA (test con richiesta reale intercettata) | **firmatari, testimoni, altri clienti e IBAN arrivavano in chiaro** → ora mascherati; istruzioni 16 mila caratteri (ok) |
| replica-test | suite Playwright | +2 test: giro schermate, privacy; tutti verdi |
| replica-diff | parità con ACCA/CAF/studi | invariata; nuove funzioni oltre l'originale (OCR, rilievo, verbale) |
| replica-entrepreneur | cosa servirebbe ancora a un professionista | proposte sotto |
| replica-brand | nome, testi, icone | coerenti ("Rassegna"), nessun marchio altrui |
| replica-launch | installazione sul telefono | **scorciatoie sull'icona**: Studio, Nuovo cliente, Calcolatori |
| replica-deploy | versioni allineate, GitHub Pages 17 MB, licenza Tesseract inclusa | ok |

## Proposte (non ancora fatte)
1. Leggere la visura PDF sul telefono (oggi l'OCR legge solo foto).
2. Foto del sopralluogo con data e posizione GPS stampate nel verbale.
3. Firma col dito nel verbale Word.
4. Dividere assistenti.js (270 KB) in moduli per manutenzione più semplice.
