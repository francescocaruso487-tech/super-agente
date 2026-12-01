# Competenza appresa: piattaforma UE per alloggi accessibili (1/12/2026)

Origine: richiesta dell'utente → Rinnovabili.it "Crisi casa, il piano UE: al via la piattaforma per finanziare alloggi a prezzi accessibili" (anche ANSA Europa, 2 notizie).

## Ricerca
- Piattaforma paneuropea di investimento lanciata dalla Commissione il 1/12/2026: autorità pubbliche + investitori privati; aderiscono Gruppo BEI, CEB, BERS, banche di promozione nazionali.
- Circa 100 miliardi l'anno di finanziamenti per la casa (partner + programmi UE, non dotazione propria).
- Servizi: informazioni sulle opportunità, buone pratiche, casi di studio, mappa interattiva dei finanziamenti per Stato membro. Non un bando.
- Fabbisogno: oltre 2 milioni di abitazioni l'anno fino al 2035.
- Assistenza gratuita: ELENA (BEI) fino al 90% dei costi di preparazione, programmi di norma sopra 30 milioni; InvestEU Advisory Hub (es. Firenze 2026).
- Non indicati: requisiti, scadenze, link operativi → l'assistente non li inventa.

## Confronto
| Serve allo studio | Prima | Ora (v114) |
| --- | --- | --- |
| Assistente informato | no | sì (ingegnere, architetto, geometra, finanza, costruttore) |
| Project fiche per banche pubbliche | no | modello "Scheda progetto per alloggi a prezzi accessibili" + Come si fa |
| Conti dell'intervento (canone/reddito, DSCR) | no | strumento "Alloggi accessibili: conti del progetto" |
| Notizie in "Da imparare" | 3 | tolte |

## Test
- `housing.py`: novità, strumento e modello nel prompt; scheda calcolata (5,72 M€, canone 455 €, 22,8% del reddito); modello e guida aperti; nessun errore.
- Verifica a mano: 40×65×2200 = 5.720.000 €; 65×7 = 455 €/mese; 455/2000 = 22,75%.
