# Giro di controllo con le 11 skill — v108 (1/12/2026)

| Skill | Cosa ho guardato | Esito |
| --- | --- | --- |
| replica-recon | mappa funzioni: Notizie, Studio (20 professionisti, 58 modelli, ~35 calcolatori), voce, colloquio | aggiornata in features (sotto) |
| replica-architect | tutto sul telefono: localStorage (pratiche, chat, rubrica) + IndexedDB (documenti); Gemini gratis | **rischio**: memoria piena = salvataggi persi in silenzio → corretto |
| replica-design | barra WhatsApp, One UI, colori del tema | coerente; banner backup aggiunto |
| replica-build | assistenti.js 210 KB, nessun framework | ok per S25; da dividere in moduli più avanti |
| replica-backend | niente server (scelta gratis); chiave Gemini solo sul telefono | ok; nessun segreto nel repo |
| replica-test | test Playwright sparsi in /tmp | **spostati nel repo**: replica/test/e2e (14 scenari, Gemini simulato) |
| replica-diff | parità ACCA/CAF/avvocati/notai/lavoro/tecnici già misurata | invariata |
| replica-entrepreneur | cosa manca a un professionista vero | scrivania, memoria, OCR, scadenze automatiche → in lavorazione |
| replica-brand | nome e testi | nessuna traccia di marchi altrui nei testi |
| replica-launch | uso personale | non applicabile |
| replica-deploy | GitHub Pages + service worker network-first, versioni allineate | ok |

## Sicurezza e privacy
- **Voce Gemini**: il testo letto conteneva nomi e dati reali del cliente → ora mascherato ("il cliente"), test: nessun nome nelle richieste.
- **Link nelle risposte**: solo http/https (niente `javascript:`).
- **Markdown**: già con escape del testo prima della formattazione (niente HTML iniettabile).
- **Dati personali**: all'IA solo segnaposto (chat, colloquio, regia) — verificato.

## Dati
- **Memoria piena**: prima l'errore veniva ignorato; ora l'app accorcia le chat delle pratiche chiuse e, se non basta, avvisa in rosso.
- **Copia di sicurezza completa**: ora include anche i **documenti allegati** e le impostazioni; il ripristino li rimette a posto.
- **Promemoria backup**: se non c'è una copia da 7 giorni compare il pulsante "Fai la copia ora".
- `navigator.storage.persist()` già attivo (il browser non cancella i dati da solo).
