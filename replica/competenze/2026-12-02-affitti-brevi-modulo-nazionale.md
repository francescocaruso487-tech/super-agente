# Competenza appresa: affitti brevi e turistici, modulo nazionale (2/12/2026)

Origine: richiesta per il Commercialista dalla notizia Altalex "Affitti brevi e turistici: la nuova modulistica nazionale tra semplificazione amministrativa e obblighi dichiarativi" (2/12/2026). Pagina Altalex non leggibile dal server: verificato su LaLeggePerTutti, ItaliaOggi, FiscoeTasse, LavoriPubblici, LeggeInChiaro.

## Ricerca
- Accordo Conferenza Unificata 1/10/2026 rep. 122/CU, GU n. 276 del 26/11/2026: modulo «Comunicazione di inizio attività per locazione breve/turistica», al Comune o SUAP.
- Solo persone fisiche fuori dall'impresa, max 2 unità nello stesso anno; dal terzo presunzione d'impresa (L. 199/2025 che modifica L. 178/2020 c. 595): P.IVA + SCIA.
- Contenuti: titolo di disponibilità, catasto, ISTAT, CIN/CIR, mq, camere, bagni, posti letto, barriere, periodo, portali, denominazione (no B&B/casa vacanze), variazioni; dichiarazioni DPR 445/2000; rilevatori gas/CO (art. 13-ter c. 7 DL 145/2023), estintori 1 ogni 200 mq min. 1 per piano (DM 3/9/2021).
- Regioni 45 giorni, Comuni 60 giorni dalla GU. Fisco invariato: cedolare 21% una unità, 26% l'altra. Restano CIN (sanzioni 800–8.000 € / 500–5.000 €), Alloggiati Web, imposta di soggiorno, ISTAT.

## Confronto
| Serve allo studio | Prima | Ora (v129) |
| --- | --- | --- |
| Assistenti informati | no | commercialista, CAF, geometra, notaio, condominio, valutatore, avvocato |
| Modulo guidato con Come si fa | no | `locbrevi` |
| Calcolo regime, cedolare, ritenute, estintori | solo cedolare vs IRPEF | «Affitti brevi: regime, tasse e sicurezza» |
| Notizia in "Da imparare" | sì | tolta (tema imparato) |

## Test `affbrevi.py`
- 12.000 + 8.000 €: 21% × 12.000 = 2.520; 26% × 8.000 = 2.080; totale 4.600; ritenute 21% × 20.000 = 4.200; da versare 400 € (verificato a mano).
- 450 mq su 2 piani → 3 estintori; 3 unità → attività d'impresa.
