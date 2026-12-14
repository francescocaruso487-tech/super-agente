# Lista da scegliere: repo, skill e idee (ricerca del 14/12, nulla installato)
Fonti guardate: GitHub, GitLab, npm, registro ufficiale MCP, liste Awesome (travisvn, BehiSecc), Radar dell'app. Codeberg e Hugging Face bloccati dal container (il Radar li legge dai server di GitHub).
Legenda: [T] gira sul telefono · [A] bot su GitHub Actions · [C] aiuto per chi costruisce l'app · [I] solo idea.

## Norme e dati italiani
1. ondata/normattiva_2_md (MIT) [A]: leggi italiane già in Markdown pulito. Migliora `norme.py` (oggi dal corpus ahmeabd).
2. dej611/italian-laws-history (MIT) [A]: ogni modifica di legge è un commit. Dà «cosa è cambiato» con data esatta, anche per L. 241/90 e DM che il corpus non ha.
3. Registro MCP: pipeworx-io/it-normattiva (Normattiva Open Data), adellorto/normattiva-mcp, SimonBerg255/gov-it-legal-mcp [I]: mostrano gli indirizzi dell'API di Normattiva da usare nel bot, senza il server MCP.
4. zornade/visura-api (AGPL) [I]: visure da SISTER. Serve l'accesso di Francesco e la licenza AGPL non si fonde: solo idea per capire il flusso.

## Documenti e moduli
5. pdfme (MIT) [T]: moduli compilabili da modello (CILA/SCIA già in progetto con pdf-lib). Dà un editor visuale dei modelli.
6. SimplePDF embed (MIT) [T]: aggiungere testo, spunte, firme su un PDF nel browser. Alternativa al nostro Faldone per i moduli dei Comuni.
7. foliojs/pdfkit e Forme (MIT) [T]: PDF nuovi con layout (preventivi, relazioni) più curati di quelli attuali.
8. Skill ufficiali anthropics/skills: pdf, docx, xlsx, webapp-testing [C]: già usate da me; webapp-testing ha trucchi per le prove del telefono.

## IA e voce
9. mnfst/awesome-free-llm-apis (CC0, 15k★) e Free-LLM (MIT, 82 fornitori) [A]: elenco vivo di IA gratuite. Il Radar potrebbe leggerli e proporre fornitori nuovi alla staffetta.
10. wllama (MIT) [T]: già nostro; i modelli senza filtri GGUF passano da qui.
11. Gemma 4 E2B ONNX con transformers.js [T]: modello piccolo con visione, da provare sul S25 per leggere foto di documenti.
12. Whisper-base/small con WebGPU [T]: già nostro (whisper.js); la versione in worker non blocca lo schermo.

## Mappe, 3D, BIM
13. ThatOpen web-ifc (MPL-2.0) [T]: lettura IFC nel browser, più veloce di quella in bim.js; serve valutare la licenza (si può usare senza modificarla).
14. Terra Draw (MIT) [T]: disegnare poligoni e linee sulla mappa (confini, aree di intervento, misure).
15. ol-cesium (BSD-2) [T]: mappa 3D con terreno; pesante, solo se vuoi il 3D del terreno.

## Funzioni del telefono
16. MiniSearch (MIT, 6 KB) [T]: ricerca nel testo tollerante agli errori di battitura; la nostra `cerca()` è a parole esatte.
17. BarcodeDetector del browser [T]: leggere QR e codici a barre nello Scanner senza libreria.
18. Periodic Background Sync / Compression Streams [T]: giro dei dati ad app chiusa (solo APK) e backup più piccoli.

## Per chi costruisce (skill)
19. trailofbits/skills, owasp-security, VibeSec [C]: controlli di sicurezza (utili quando arriva il turno di cifratura e sicurezza, a fine percorso).
20. Design Auditor / uizze (accessibilità e regole di grafica) [C]: revisione automatica del contrasto e dei tasti.
21. obra/superpowers (già in uso), get-shit-done [C]: metodo; nulla da aggiungere.

## Non adatti (motivo)
Server MCP in generale (servono un computer acceso), Crawlee/Playwright MCP (bloccati dai siti, regola anti-aggiramento), Kokoro/HeadTTS (solo inglese), SuperMap iClient (cinese, doppione di OpenLayers), Companion-Space e simili (doppioni).
