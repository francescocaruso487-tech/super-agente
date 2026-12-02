# Competenza: portale edilizia scolastica per il Geometra (2/12/2026)

Origine: notizia "Edilizia scolastica, Valditara presenta il nuovo portale" (Google News). È lo stesso portale «Edilizia in un clic» del MIM già imparato in v118 per Privacy/DPO: la notizia era tornata in "Da imparare" perché il titolo diceva «portale» invece di «piattaforma».

## Confronto
| Serve al geometra | Prima (v118) | Ora (v130) |
| --- | --- | --- |
| Sapere che esiste il portale | sì | sì, con il punto di vista del tecnico (incarichi, confronto portale-cantiere, Anagrafe) |
| Accesso civico e priorità | scuolaacc, scuolaed | invariati |
| Fascicolo tecnico dell'edificio per l'ente | no | modello `fascscuola` con Come si fa |
| Ritardo lavori e penali | no | «Lavori pubblici in ritardo? Tempo, avanzamento e penali» (art. 126 D.Lgs. 36/2023: 0,5–1,5‰/giorno, max 10%) |
| Notizia in "Da imparare" | tornata | filtrata anche con «portale» |

## Test `scuola_geometra.py`
- 1/3–31/12/2026, 40% al 30/9/2026: tempo 70%, forte ritardo, fine stimata 15/08/2027.
- Al 30/1/2027: 30 giorni oltre, 1‰ di 500.000 € = 500 €/giorno → 15.000 €; tetto 50.000 € dopo 100 giorni (verificato a mano).
