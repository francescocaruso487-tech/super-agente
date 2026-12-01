# Competenza appresa: IMU precompilata (1/12/2026)

Origine: bacheca "Da imparare" → notizia "Imu precompilata dal 2027, come funziona la nuova piattaforma digitale".

## Ricerca
- Piattaforma MEF pronta, debutto con il saldo IMU di dicembre 2027 (non con l'acconto di giugno 2027).
- Il contribuente vede gli immobili collegati al codice fiscale, seleziona esenzioni e riduzioni, trova l'importo calcolato (precompilata modificabile), paga con F24 o QR PagoPA, avvisi su app IO.
- Dal 2027 dichiarazione IMU solo telematica, entro il 30 giugno dell'anno successivo.

## Confronto
| Serve allo studio | Prima | Ora (v103) |
| --- | --- | --- |
| Assistenti informati sulla precompilata | no | sì (geometra, CAF, commercialista, notaio, perito) |
| Verifica preventiva degli immobili del cliente | no | modello "Verifica immobili per l'IMU precompilata" con Come si fa |
| Calcolo IMU con riduzioni (comodato, inagibile, storico, concordato) | no | sì, nel calcolatore IMU |
| Promemoria debutto | no | scadenzario 16/12/2027 |

## Test
- Calcolatore: rendita 800, A, 10,6‰ → 1.424,64 €; concordato 1.068,48 €; comodato 712,32 € (verificati a mano).
- Playwright: prompt del geometra contiene la novità; modello e guida si aprono; notizia tolta da "Da imparare".

## Aggiornamento v115 (1/12/2026, seconda richiesta dalla notizia di Immobiliare.it News)
- La competenza esisteva già (v103); la notizia era tornata in "Da imparare" perché ripresa da un'altra fonte con id diverso.
- Ricerca: fino al saldo 2026 e all'acconto giugno 2027 modalità ordinarie; dichiarazione IMU solo telematica (art. 26 D.Lgs. 147/2026), integrazione con la precompilata da chiarire.
- Costruito: strumento "IMU precompilata: quanto costa una rendita sbagliata" (rendita in catasto vs corretta, differenza annua e su N anni); ravvedimento operoso anche per il geometra; passo nella guida del modello; filtro per temi già imparati in "Da imparare" (IMU precompilata, delega GSE, app Sarno, piattaforma alloggi).
- Test `imurend.py`: 980 → 1.745,18 €; 820 → 1.460,26 €; differenza 284,93 €/anno, 1.424,64 € in 5 anni (verificato a mano: 980×1,05×160×10,6‰).
