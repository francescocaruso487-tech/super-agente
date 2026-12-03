# Competenza: QGIS per la verifica rapida dei vincoli (Architetto, 3/12/2026)

## Ricerca
- QGIS (libero, GPL) è client WMS 1.1.1/1.3, WMTS e WFS: si collegano i servizi dei portali pubblici tramite Gestore sorgenti dati ▸ WMS/WMTS (documentazione ufficiale QGIS, «Lavorare con i protocolli OGC»).
- Strati utili: catasto WMS Agenzia Entrate (già nell'app), vincoli paesaggistici e beni culturali (Ministero della Cultura), Geoportale Nazionale, cartografia regionale, PAI dell'Autorità di bacino, tavole del PUC/PRG.
- Sistemi di riferimento: RDN2008 / UTM 33N EPSG:6708 (consigliato), Gauss-Boaga Roma40 Est EPSG:3004, ED50 UTM 33N EPSG:23033.
- Georeferenziatore: punti minimi per Lineare/Helmert 2, polinomiale 1 3, 2 6, 3 10, proiettiva 4, TPS ~10; errore di graficismo 0,2 mm × scala.

## Confronto
| Serve all'architetto | Prima | Ora (v151) |
| --- | --- | --- |
| Relazione di verifica vincoli | no | modello `vincoliqgis` con Come si fa |
| Controllo della georeferenziazione e UTM | no | strumento `georef` |
| Istruzioni per gli assistenti | no | novità operativa a 7 figure |
| Notizia in "Da imparare" | sì | tema imparato |

## Test `qgis_vincoli.py`
Scala 1:5000: graficismo 1,00 m, ammissibile 2,50 m; residui 0,8 1,2 0,5 1,6 0,9 0,7 → RMS 1,02 m (verificato a mano) → accettabile. 41.0725 N, 14.3322 E → E 443.898,4 N 4.547.020,1 (uguale a pyproj EPSG:4326→6708).
