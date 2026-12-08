---
name: trova-la-causa
description: Da usare SEMPRE quando qualcosa nell'app non va (errore, test rotto, comportamento strano, lamentela di Francesco) PRIMA di proporre o scrivere una correzione.
---

# Trova la causa prima di correggere

Adattata da `systematic-debugging` di obra/superpowers (MIT, © Jesse Vincent). Scelta da Francesco l'8/12 (v210).

**Regola di ferro: nessuna correzione senza aver trovato la causa vera.** Correggere il sintomo è un fallimento:
nell'app è già successo più volte (es. v205: la chat «si sovrascriveva» perché `aggiorna()` ridisegnava il campo, non per la tastiera).

## 1. Indaga (prima di toccare il codice)
1. **Leggi l'errore per intero**: messaggio, riga, file. In `assistenti.js` le righe sono lunghissime: cerca il punto con `grep -n -o ".\{80\}PAROLA.\{80\}"`.
2. **Riproducilo**: scrivi (o adatta) un test in `replica/test/e2e/` con le IA finte (`ctx.route`) che fa vedere il problema. Se non si riproduce, raccogli altri dati: non tirare a indovinare.
3. **Guarda cosa è cambiato**: `replica/lavoro.md` (diario), `git log -5 -p -- FILE`. Più thread pubblicano lo stesso giorno: il colpevole può essere una versione di un'altra chat.
4. **Più pezzi in gioco** (app → ponte Cloudflare → IA, oppure bot → `docs/data/*.json` → app): controlla cosa entra e cosa esce da ogni pezzo e trova *dove* si rompe prima di cercare *perché*.
5. **Risali all'origine**: da dove viene il valore sbagliato? Chi lo ha scritto? Correggi lì, non dove esplode.

## 2. Confronta
- Trova nell'app una cosa simile che funziona (un'altra chiamata IA, un altro pannello, un'altra sentinella) e scrivi tutte le differenze, anche le piccole.

## 3. Un'ipotesi alla volta
- Scrivi: «Penso che la causa sia X perché Y». Fai la modifica più piccola che la prova. Funziona → passo 4. Non funziona → nuova ipotesi, **senza** accumulare correzioni una sopra l'altra.
- Se non capisci qualcosa, dillo. Dopo 3 tentativi falliti fermati: forse è sbagliato il disegno, non il dettaglio.

## 4. Correggi e blocca la ricaduta
- Il test del punto 1 prima fallisce, dopo la correzione passa (rosso → verde). Lascialo nel repo così l'errore non torna.
- Nel diario (`replica/lavoro.md`) scrivi in una riga la **causa** trovata, non solo «corretto».
- A Francesco racconta la causa in italiano semplice, una frase.
