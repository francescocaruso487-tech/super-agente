# Giro di controllo con le 11 skill (v139 → v146)

| Skill | Cosa ho controllato | Esito | Intervento |
|---|---|---|---|
| 1. Recon | features.csv aggiornato con le funzioni v142-v146 | 20 righe nuove, 2 «skip» motivati (punti fiduciali, subalterni) | – |
| 2. Architect | localStorage (limite ~5 MB), file del catasto, carico di calcolo | cache risposte poteva arrivare a ~480 KB | cache ridotta a 25 voci × 8.000 caratteri; indici catasto in Cache Storage, non in localStorage |
| 3. Design | giro delle schermate chiaro/scuro a 412 px, nuovi pannelli | nessun elemento fuori schermo | stile per pannello opportunità e controlli della mappa |
| 4. Build | `node --check` di tutti i file, librerie | Leaflet non permetteva la rotazione | mappa passata a OpenLayers 10 (BSD-2): rotazione con due dita, bussola per tornare a nord, scala |
| 5. Backend | bot catasto, richieste via ntfy | il canale ntfy è pubblico: chiunque potrebbe chiedere codici a caso | il bot accetta solo codici presenti in comuni.json (max 12 per giro) |
| 6. Test | suite Playwright | 54 test; 2 fallivano solo per il percorso dei file | percorsi resi assoluti; tutti verdi |
| 7. Diff | parità con formaps | aggiunta la rotazione | restano fuori: punti fiduciali, quadro d'unione, limiti amministrativi |
| 8. Entrepreneur | cosa chiede il tecnico | «trovare la soluzione migliore e sapere subito le novità utili» | 💡 Opportunità: novità che servono a una pratica (chat, faldone, Studio, badge) + istruzione all'assistente |
| 9. Brand | attribuzioni e licenze | CC BY 4.0, OSM, OMI sempre visibili; OpenLayers BSD-2 con licenza in vendor/ol | Leaflet rimosso |
| 10. Launch | versioni e cache | v146 in app.js, sw.js e index.html | – |
| 11. Deploy | GitHub Pages, bot | sw: shell con mappa.js, librerie in cache separata | – |

Non verificabile da qui: comportamento su telefono reale (gesti a due dita, WMS dell'Agenzia, risposte reali di Gemini).
