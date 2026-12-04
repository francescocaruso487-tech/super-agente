# Competenza: formatori sulla sicurezza e Accordo 2025 (Geometra, 4/12/2026)

## Ricerca
- L'Accordo 17/4/2025 conferma per tutti i corsi il docente qualificato ai sensi del D.I. 6/3/2013 (PuntoSicuro 4/2/2026) e aggiunge requisiti: responsabile del progetto formativo = docente qualificato + 3 anni di esperienza; requisiti specifici per alcuni moduli (AiFOS, quadro PoliTo).
- Aggiornamento formatori triennale (24 ore); per i già qualificati al 18/3/2014 scadenze 2017, 2020, 2023, 2026 (Certifico) → prossima 18/3/2029.
- Crediti: aggiornamento formatore valido per RSPP/ASPP (Parte V dell'Accordo).

## Confronto
| Serve | Prima (v150) | Ora (v157) |
| --- | --- | --- |
| Ore e scadenze dei corsi per ruolo | corsisic | invariato |
| Qualifica e aggiornamento del formatore | no | strumento `formatore` |
| Dossier del formatore | no | modello `formatoresic` |
| Notizie «Corso datore di lavoro…» ancora in Da imparare | sì (filtro troppo stretto) | filtro allargato |

## Test `formatore_sic.py`
Qualificato al 18/3/2014, al 4/12/2026: triennio 18/03/2026–18/03/2029, 16/24 ore → mancano 8 ore; esperienza 5 anni → può fare il responsabile del progetto formativo (verificato a mano).
