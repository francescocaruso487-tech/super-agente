# Competenza: piattaforma UE case accessibili per il Geometra (2/12/2026)

Origine: notizia "Ue, al via la piattaforma di investimenti per le case accessibili" (Google News). Stessa piattaforma paneuropea già imparata in v114 (scheda progetto `housing`, strumento «Alloggi accessibili: conti del progetto», geometra già incluso). Era tornata in "Da imparare" perché il titolo diceva «case» invece di «alloggi».

## Ricerca (angolo del geometra)
- Il Piano europeo (COM(2025) 1025) punta su nuove costruzioni ma anche su riconversione di edifici esistenti e ristrutturazione; in UE circa il 20% delle case è inutilizzato (Commissione, Regione Toscana).
- Piattaforma con BEI e banche di promozione: raccoglie opportunità, non è un bando.

## Confronto
| Serve al geometra | Prima (v114) | Ora (v131) |
| --- | --- | --- |
| Scheda progetto per i finanziatori | housing | invariata |
| Censimento immobili vuoti da recuperare | no | modello `censsfitti` con Come si fa |
| Recupero vs nuova costruzione per alloggio | no | «Recuperare o costruire? Costo per alloggio accessibile» |
| Notizia in "Da imparare" | tornata | filtrata anche con «case/casa» |

## Test `recupero.py`
1.200 mq / 75 = 16 alloggi; recupero 1.320.000 € (82.500/alloggio); nuovo 1.800×1.200+300.000 = 2.460.000 € (153.750); canoni 1.200×6×12 = 86.400; netto 64.800; rendimento 4,91%; rientro 20,4 vs 38,0 anni; risparmio 1.140.000 € (verificato a mano).
