# Competenza: Eduscopio e privacy della scuola (Privacy e DPO, 3/12/2026)

## Ricerca
- Eduscopio.it (Fondazione Agnelli, dal 2014, gratuito, edizione ogni dicembre): confronta le scuole superiori con l'Indice FGA (media voti universitari + crediti, 50% ciascuno), diplomati in regola e occupazione per tecnici/professionali.
- Dati: Anagrafe nazionale degli studenti (ANS), Anagrafe studenti universitari (ANSUL), Comunicazioni obbligatorie del Ministero del Lavoro; pubblica solo aggregati per scuola.
- Fonti: comunicato Fondazione Agnelli 2025, OrizzonteScuola, Tecnica della Scuola, Avvenire, Studentville.

## Angolo del DPO
Citare Eduscopio è lecito (fonte e anno). I rischi sono nei trattamenti della scuola: questionari agli ex studenti, pubblicazione di dati con pochi studenti per indirizzo, esiti individuali sul sito, foto e testimonianze agli open day.

## Confronto
| Serve al DPO | Prima | Ora (v152) |
| --- | --- | --- |
| Pacchetto privacy per esiti e orientamento | no | modello `esitiprivacy` con Come si fa |
| Controllo celle piccole prima di pubblicare | no | strumento `celle` |
| Istruzioni per gli assistenti | no | novità operativa (privacy, digitale, avvocato) |
| Notizia in "Da imparare" | sì | tema imparato |

## Test `eduscopio_privacy.py`
Scientifico 48, Classico 22, Linguistico 4, Scienze umane 11 (tot 85), soglia 5: Linguistico ⛔ (4,7%), 3 su 4 pubblicabili, avviso di ricavabilità per sottrazione (verificato a mano).
