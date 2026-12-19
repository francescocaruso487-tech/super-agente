---
name: nuova-idea-app
description: Valuta un repo, una skill o un'idea per l'app Super Agente e trasformala in proposte concrete per Francesco.
---

# Da un repo o un'idea a una proposta per l'app

1. **Leggi la memoria del progetto** (spunti-repo, ecc, grafica, ia, cervello): non riproporre cose già valutate o applicate.
2. **Controlla cosa c'è già nell'app** con `grep` in `docs/*.js` e `scripts/*.py` (OCR, PDF, Whisper, mappa, OMI, codice fiscale, Word, Normattiva, sentenze, Cloudflare, web-llm…).
3. **Scarta** ciò che chiede un PC, Termux, un server a pagamento, la carta di credito, React/framework pesanti o non funziona in italiano.
4. **Si prendono le idee, non si installa il repo**, salvo librerie piccole e con licenza libera (MIT, Apache, BSD) da mettere in `docs/vendor/` citando licenza e autore.
5. Per ogni proposta scrivi **cosa cambia nella giornata di Francesco** (non come funziona), cosa deve fare lui (se qualcosa) e se è gratis.
6. Porta 3-6 proposte numerate con una raccomandazione e chiedi quali applicare. Dopo il sì: implementa, prova, pubblica con `pubblica-versione`.
7. Salva in memoria cosa è stato valutato, scelto o scartato e perché.
8. **Aggiorna `docs/registro-repo.json`** (scartate / valutate / voci / in_arrivo) a fine valutazione e pubblica: l'app mostra l'esito da sola nel Radar.
