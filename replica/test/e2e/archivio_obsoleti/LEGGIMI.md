# Prove archiviate (12/12/2026, passata di chiusura)
Non sono più nel giro perché provavano cose cambiate o tolte. Nessuna asserzione è stata indebolita: sono rimaste com'erano.
- `altre_ia.py`, `ia_gratis_omniroute.py`, `idee_repo_ia.py`: provavano SambaNova, LLM7, OVHcloud e l'ordine Kilo/LLM7 (tolti in v197). L'ordine delle IA oggi è coperto da `riserve.py`.
- `indietro_audio.py`: usava i vecchi selettori dello Studio (prima del ritocco grafico v273-v283). Il tasto Indietro oggi è coperto da `indietro.py`. La lettura ad alta voce resta da provare sul telefono vero.

## Seconda ondata (12/12/2026, lancio di tutte le prove con `replica/test/tutte.py`)
Questi 14 file sono esplorazioni che stampano cose a video, senza controlli veri (nessuna asserzione) e usano i vecchi tasti dello Studio, spariti col ritocco grafico: `chiavi_consumi`, `coll`, `delega`, `faldone`, `imp`, `imu`, `ogni_tasto`, `opportunita`, `ptt`, `regia`, `ricerca_decisioni`, `team`, `tts`, `versioni_occhi_video`. Le funzioni sono coperte da prove nuove con controlli (approvazioni, gestore_ia, comandi_liberi, cantiere, backup, memoria_strati…). Archiviarle non toglie nessun controllo.
- `pannello_chiavi_semplice.py`: provava la scheda di OVHcloud (tolta in v197). Il pannello chiavi è coperto da `gestore_ia.py` e `backup.py`.
- scheda_sintesi_gate.py (v373): il tasto «relazione» ora sta dentro «Strumenti: redigi o controlla» con ricerca; la prova cliccava il vecchio tasto. Da riscrivere se serve.
