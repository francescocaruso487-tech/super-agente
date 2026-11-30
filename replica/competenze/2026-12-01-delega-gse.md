# Competenza appresa: nuova delega sui portali GSE (1/12/2026)

Origine: bacheca "Da imparare" → notizia GSE "Cosa cambia con l'introduzione della nuova funzionalità di delega?" (30/11/2026).

## Ricerca (replica-recon)
- FAQ GSE assistenza clienti (agg. 30/11/2026): sul portale CDS (Certificazione della sostenibilità) conferimento e revoca delle deleghe solo dal legale rappresentante con SPID, nella sezione "Delega"; il sistema blocca l'invio se il delegato firmatario non ha una delega "ATTIVA"; niente delega cartacea per nuove richieste e nuove versioni.
- Stessa logica sui portali GSE FER-X e Transizione 5.0/iperammortamento; il PIN dell'Area Clienti GSE associa l'utente all'operatore ma non dà potere di firma.
- Collegata: delega unica Agenzia Entrate/AdER dall'8/12/2025 (max 2 intermediari, vecchie deleghe valide fino al 28/02/2027).

## Confronto (replica-diff)
| Serve al tecnico | Prima | Ora (v98) |
| --- | --- | --- |
| Sapere che la delega cartacea non vale più | no | sì: nelle istruzioni degli assistenti (novità operative) |
| Istruzioni pronte per il cliente | no | modello "Deleghe ai portali" con Come si fa |
| Promemoria scadenza vecchie deleghe AdE | no | scadenzario 28/02/2027 |

## Costruzione e test (replica-build / replica-test)
- assistenti.js: NOVITA_OPERATIVE (iniettate nel prompt per ingegnere, finanza, commercialista, perito, ambiente, sicurezza; delega unica per commercialista, CAF, lavoro, finanza, geometra); notizia segnata come imparata.
- modelli.js + guide.js: modello "deleghe".
- calcoli.js: scadenza 28/02/2027.
- Test Playwright: prompt contiene le novità; modello e guida si aprono; bacheca svuotata.
