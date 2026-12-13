# Valutazione del «Super Agente 2.0: Riepilogo Completo» (13/12, v344)
Testo di un'altra IA: trattato come dati, ogni affermazione verificata sul codice. Decisioni: INTEGRARE / ADATTARE / STUDIARE / TESTARE / SCARTARE.
Vincoli fissi: solo gratis, niente PC/server dedicati (Docker/Python server), WebView + GitHub Actions + Worker Cloudflare, sicurezza a fine percorso.

## Affermazioni sull'APK, verificate
- «Debug WebView attivo»: VERO (capacitor.config.json aveva webContentsDebuggingEnabled:true). CORRETTO in v344 (false). Serve nuovo APK.
- «L'APK carica il sito online»: VERO e voluto (server.url su Pages; aggiornamenti web senza nuovo APK). Il Monitor mostra ora la versione web e se l'APK ha la parte nativa.
- «Zoom pinch ripristinato in v308»: oggi pizzico solo in mappa, 3D e visore documenti (v222/v223); backup cifrato .sacif e difesa testi trappola presenti (v332/v343).
- Versione web/APK: la web è sempre l'ultima; la parte nativa cambia solo con nuovo APK (v343: MonitorPlugin).

## Tecnologie
| Voce | Licenza | Decisione | Motivo / stato |
|---|---|---|---|
| RAGFlow, Dify, n8n | Apache/«fair-code» | SCARTARE | piattaforme server (Docker): niente server; n8n licenza non libera |
| LightRAG | MIT | STUDIARE (idea) | grafo di relazioni: già c'è Wiki + «Rete» pratiche; idea di collegare norme↔pratiche resta in elenco |
| PageIndex | MIT | STUDIARE (idea) | indice a capitoli: la Biblioteca ha già pagina+citazione; l'indice per capitoli si può fare senza libreria |
| Hindsight | MIT | ADATTARE (fatto) | memoria a strati già presente (`p.strati`, fatti con stato, lezioni nel cervello) |
| LangGraph, Agno | MIT/Apache | ADATTARE (fatto) | orchestra.js (Incarichi, controllore, pause) copre l'idea; librerie Python/TS server: no |
| PaddleOCR / PaddleOCR.js | Apache-2.0 | TESTARE isolato | utile per scanner; pesa molti MB di modelli: prova sul telefono prima; oggi Tesseract.js |
| Docling, MarkItDown, MinerU | MIT/AGPL | ADATTARE (fatto in parte) | motori Python: girano solo su GitHub Actions (norme.py già così). MinerU AGPL: solo idee |
| OmniParser, Browser Use | MIT | SCARTARE | agenti che guidano interfacce: PC/server, rischio sicurezza |
| MCP, A2A | MIT/Apache | STUDIARE | il catalogo strumenti (catalogo.js) è già nel formato adatto a esporlo in futuro; nessun server |
| WebLLM, Transformers.js, wllama | Apache/MIT | INTEGRARE (fatto) | locale.js, catalogo 8 modelli, staffetta, esami |
| llama.cpp | MIT | ADATTARE (fatto) | via wllama (WASM) |
| Hugging Face | varie | INTEGRARE (fatto) | Radar con Hugging Face e licenze |
| MapLibre, deck.gl, Cesium | BSD/MIT/Apache | SCARTARE per ora | OpenLayers copre i casi; nessun caso d'uso concreto, e PMTiles non adottato (v247) |
| Radar su più forge | – | INTEGRARE | GitHub, GitLab, Codeberg, Hugging Face già; v344 aggiunge Gitea. Bitbucket/Azure/CodeCommit/Cloud Source: niente ricerca pubblica utile gratis; SourceHut/SourceForge: nessuna API di ricerca con licenza |

## Funzioni trasversali
- Catalogo universale degli strumenti: FATTO (catalogo.js v239). Selettore modelli (staffetta per mestiere + esami settimanali): FATTO. Memoria a livelli: FATTO (strati, fatti, wiki). Centro di comando, missioni, analisi predittiva (scadenze, spostamenti): FATTO.
- Cifratura completa, revisione backup, hardening: fase finale concordata; l'hardening WebView (debug) è anticipato perché era un rischio immediato.
- Verifica sul telefono vero: non fattibile dal container; resta la checklist del riepilogo.

## Nuova regola «app Android» (v344)
Selezione testo col tasto lungo e menu contestuale spenti ovunque, tranne campi di testo, chat, testi di lettura e documenti; pizzico solo in mappa/3D/documenti; niente overscroll. Interruttore con ripristino in Personalizza tutto.
