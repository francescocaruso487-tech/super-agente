# Mappa catastale – analisi con le 11 skill (v143)

Riferimento: formaps.it (solo pagine pubbliche: home e «Come funziona»). Nessun codice copiato, solo funzioni.

## 1. Recon – cosa fa l'originale
- Ricerca per indirizzo; per provincia/comune/foglio/particella; punti fiduciali; zone OMI; POI; valutatori.
- Livelli: fogli, particelle, fabbricati, acque, strade, zone OMI, limiti amministrativi, classificazione sismica, sezioni Istat; punti fiduciali.
- Misure (distanze, poligoni con superficie e perimetro), riferimenti manuali, quadro d'unione, acquisto documenti (a pagamento).

## 2. Architect – fonti gratuite verificate (sonde in replica/sonde/)
| Fonte | Gratis | Senza account | App web la legge? | Uso |
|---|---|---|---|---|
| WMS catasto Agenzia Entrate (CC BY 4.0) | sì | sì | solo come immagine (niente CORS, niente EPSG:3857 → immagine in EPSG:4258 sopra la vista) | particelle, numeri, fabbricati, fogli |
| WFS catasto (CC BY 4.0) | sì | sì | no (niente CORS) → lo legge il bot | indice per comune: ricerca foglio/particella, tocco, superficie, estratto |
| Geopoi OMI (zoneomi.php, stampaomi.php) | sì | sì | sì (CORS *) | zone, semestri, quotazioni €/m² vendita e affitto |
| Nominatim OpenStreetMap | sì (uso leggero) | sì | sì | indirizzo → punto, punto → comune |
| ntfy.sh | sì | sì | sì | l'app chiede al bot di preparare un comune |
| Punti fiduciali | non trovato un servizio gratuito usabile | – | – | escluso |
| Subalterni | no (visura / elaborato planimetrico) | – | – | escluso: si salva il sub dettato, la mappa mostra la particella |
| Download perimetri OMI (perimetri.php) | – | – | risponde errore 500 | non usato (le zone arrivano già da zoneomi.php) |

## 3. Design / 4. Build
- docs/mappa.js (foglio a tutto schermo, Leaflet 1.9.4 BSD-2 in docs/vendor/leaflet), strati con interruttori, dettatura con il dizionario, pannello in basso.
- scripts/catasto.py + .github/workflows/catasto.yml: indice compatto per comune (poligoni delta-codificati, Douglas-Peucker 0,2 m), elenco comuni con codice catastale (data/comuni.json).

## 5. Backend
- Nessun server: bot GitHub Actions (ogni ora legge le richieste su ntfy, rifà ogni comune dopo 180 giorni). Nessuna chiave, nessun dato personale inviato (solo il codice del comune).

## 6. Test – replica/test/e2e/mappa.py
ricerca dettata/scritta, forma breve 5/1010, particella inesistente, comune non pronto → richiesta al bot, tocco, OMI con quotazioni, misura, nuova pratica dalla mappa, Dati → mappa → «Metti nella pratica» → fatti, estratto nel Faldone, dettatura → foglio/particella/sub, indietro chiude.

## 7. Diff – parità con l'originale
| Funzione | formaps | noi |
|---|---|---|
| Ricerca indirizzo | sì | sì |
| Ricerca foglio/particella | sì | sì (comuni preparati dal bot, entro ~1 ora dalla prima richiesta) |
| Particelle, numeri, fabbricati, fogli | sì | sì |
| Acque, strade | sì | non attivati (si possono aggiungere: stesso WMS) |
| Zone OMI + valori | sì | sì, con quotazioni per stato conservativo |
| Punti fiduciali | sì | no (nessuna fonte gratuita aperta trovata) |
| Misure | sì | sì |
| Rotazione con due dita | sì | sì (v146, OpenLayers) |
| Quadro d'unione | sì | no (in lista) |
| Limiti amministrativi, sismica, Istat | sì | no |
| Valutatori, POI | sì | no (non utili allo studio) |
| Documenti a pagamento | sì | no (fuori dal «solo gratis») |
| Collegamento alla pratica, dettatura, Faldone, nuova pratica dal punto | no | sì |

## 8. Entrepreneur – cosa conta per lo studio
Il valore non è la mappa in sé ma il tempo risparmiato: dal dettato «foglio 5 particella 1009» alla particella evidenziata, ai dati nella pratica, alla zona OMI per la stima e all'estratto nel Faldone senza cambiare app.

## 9-11. Brand, launch, deploy
Uso personale: nessun nome nuovo; attribuzioni sempre visibili (CC BY 4.0, OSM); pubblicazione con il solito GitHub Pages.
