# Piano di prova (14/12, v385) — flussi principali a larghezza telefono (412 px)
Prove automatiche: `python3 replica/test/tutte.py` (219 prove). Giro da utente con tocchi veri: `replica/test/e2e/giro_utente.py`.
- F01 Home: matita OFF (statica) / ON (Aggiungi, Modifica, profili di fabbrica) · giro_utente, modo_modifica, home_widget_edit, profili
- F02 Barra in alto: 5 icone uguali, tocco ≥44 px · giro_utente
- F03 Schermate (Home, Notizie, Cerca, Studio, Altro): niente esce dallo schermo, niente errori JS/console/4xx · giro_utente, giro_schermate
- F04 Studio e chat: apri pratica, scrivi, risposta, niente «sta scrivendo» né «in attesa» · giro_utente, chat_veloce_sospesi, coda_tecnici
- F05 Messaggi sospesi: ripresa ogni 30 s, stop dopo 6 min fermi, Riprova · chat_veloce_sospesi
- F06 Motore IA: scelta schermata > generale, Riservato forza Locale, evento unico · ia_unica, motore_ia, gara_locale, gestore_ia
- F07 Eliminazioni: popup «Eliminare?» con Annulla su 48 tasti · conferma_elimina
- F08 Indietro unico, popup centrati · indietro, popup_centrati, giro_utente
- F09 Prestazioni con dati grandi (CPU ×4): Biblioteca 4000 pezzi · prestazioni, prestazioni_biblioteca
Non automatizzabile senza il telefono: GPU/WebGPU e modelli locali veri, notifiche Android, widget, area sicura, gesti, tempi reali.
