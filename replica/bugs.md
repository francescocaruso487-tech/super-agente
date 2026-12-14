# Bug trovati e corretti (14/12)
| ID | Gravità | Cosa | Corretto in |
|---|---|---|---|
| B1 | S2 | Chat «ferma»: ripresa dei messaggi sospesi solo una volta a 4 s, nessun Riprova, lavoro fermo blocca la coda | v384 |
| B2 | S2 | «Modalità riservata» e selettore Internet/Locale/Libero decidevano separatamente (conflitto) | v384 |
| B3 | S2 | «Inizia il test d'ingresso» chiedeva «Eliminare?» (v382) | v384 |
| B4 | S2 | Funzione sorveglia() doppia copriva l'originale (v384) | v385 |
| B5 | S3 | «Model not loaded»: motore non ricaricato, errore tecnico mostrato | v380 |
| B6 | S2 | Blocchi di 1-3 s: indice Biblioteca e icone tue su tutta la pagina | v383 |
| B7 | S4 | Prove pila/rinomina/finanza Worker non aggiornate alle nuove regole | v384 |
## Da controllare
- worker/telegram_aeree.mjs («Buongiorno…») fallisce anche prima: probabile dipendenza dalla data.
- Sul telefono: tempi veri, WebGPU, notifiche, widget, gesti, area sicura.
