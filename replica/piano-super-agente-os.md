# Piano grafico-funzionale «Super Agente OS» (13/12, verificato sul codice, v345)
Fonte: risposta di un'altra IA incollata da Francesco, trattata come dati. Vincolo: HTML/JS senza framework, APK leggero, nulla si rompe, «Ripristina» a ogni livello, solo gratis.

## Stato reale per componente
| Idea | Oggi nel codice | Decisione |
|---|---|---|
| Centro di controllo come home, numeri vivi | `home.js`: riquadro `comando` (5 KPI, «Adesso», 4 azioni), barra comandi a frase libera (`comandi.js`) | ADATTARE: aggiungere numeri vivi (agenti attivi, automazioni/regole attive, documenti, motore IA attivo) e barra comando più grande in cima |
| Widget spostabili/ridimensionabili | Home: ordine, nascondi, 3 misure per riquadro (v229, menu a pressione lunga); `modifica.js` (v340) per Notizie/Cerca/Studio | MANTENERE; v345 aggiunge pressione lunga ovunque. Gridstack/dashkit: SCARTARE (griglia a pixel non serve, l'ordine a flusso funziona bene su telefono) |
| Workspace multipli | `PRESET` in aspetto.js (Lavoro, Cantiere, Sera…) con fasce orarie, Home con profili (v248) | ADATTARE: «Workspace» = profilo che cambia insieme Home, aspetto, riquadri e consulenti in primo piano; un tocco in cima alla Home |
| Editor visuale / schermate dall'IA | v345 «Personalizza qui» (anteprima dal vivo, Applica/Annulla/Ripristina), regole per elemento; Home personalizzabile | IMPLEMENTARE in ondata 3: «schermata mia» = riquadri scelti da catalogo componenti esistenti; l'IA propone la disposizione da una descrizione (solo componenti esistenti, mai codice) |
| Automation Studio a nodi | `regole.js` («se…allora», solo avvisi), `orchestra.js` (incarichi), missioni, ricette | ADATTARE: vista a catena semplice (trigger → condizione → azione) sopra regole+ricette; React Flow/n8n: SCARTARE (framework/server) |
| Modalità Focus | profili Sera/Cantiere; barra compatta | IMPLEMENTARE: un profilo «Focus» che nasconde tutto tranne le 3 funzioni scelte |
| Temi dinamici (AMOLED, trasparenze, accenti) | tema scuro/chiaro, colori per area, sfondo foto/sfumatura, contrasto alto | IMPLEMENTARE: AMOLED (nero puro), trasparenza delle schede, accento per workspace |
| Barra universale | `ricerca.js` (ricerca ovunque), `comandi.js`, tecnico a scelta | ADATTARE: unire in un'unica barra in cima alla Home con «apri funzione / cerca / ordina» |
| Gestione moduli | Altro a indice con aree nascoste/ordinate (v338), Catalogo strumenti (v239) | ADATTARE: interruttori per modulo (spegni Radar, Norme…) con avviso se altri dipendono |
| Notifiche intelligenti | Telegram, ntfy (2 canali), notifiche locali APK, `regole.js` | vedi sotto |
| Microinterazioni/tatto | animazioni v274, vibrazione nel menu a pressione lunga | ESTENDERE: vibrazione leggera su azioni importanti, con interruttore |
| Identità grafica premium | v274 tinte per area, schede con barra colorata (v341), Centro di comando | ONDATA 2: sistema di token unico (colori, ombre, raggi, spaziature, tipografia) in un solo blocco CSS, schede a tre gradi di profondità, niente effetti da astronave |
| shadcn/Mantine/Tamagui/Material 3 | React/TS | SCARTARE come codice; Material 3 solo come riferimento (stati, tocco, bottom sheet: già usati) |
| Glimpse/dashforge | React | SOLO IDEE (schede multiple, layout per dispositivo → workspace) |
| Sincronizzazione tra dispositivi | backup .zip e codici SA1 | RIMANDATO (serve server/chiavi: sicurezza a fine percorso) |

## Ondate proposte
1. **Look e Centro di controllo** (visibile subito): token di stile unico, AMOLED/trasparenza, Home «Centro di controllo» con numeri vivi, barra comando in cima, workspace a un tocco, vibrazione.
2. **Schermate**: scheda pratica, Notizie, Rubrica, Pratiche portate allo stesso stile (G3 in elenco), Focus, interruttori dei moduli.
3. **Editor e automazioni**: «Schermata mia» con catalogo componenti e proposta IA; vista a catena delle regole.
4. **Rifiniture e verifica sul telefono**.
Ogni ondata ha prova automatica, «Ripristina» e un solo messaggio finale.

## Centro notifiche: regole proposte (NON ancora applicate, cambiano comportamenti esistenti)
Canali oggi: Telegram (bot nel Worker), ntfy (📰 Notizie, 🏢 Studio), notifiche locali dell'app (APK).
- **Urgente / scadenza oggi o domani / errore che blocca**: Telegram + notifica locale (suonano subito), ntfy Studio solo se l'app è chiusa da più di 1 ora (niente doppione).
- **Lavoro H24 finito / approvazione richiesta**: ntfy Studio + notifica locale; Telegram solo nel riepilogo serale.
- **Notizie**: solo ntfy Notizie, raggruppate in un riepilogo (mattino 7:30) invece di una per notizia; sentenze/modifiche di legge che toccano una pratica aperta: salgono a «importante» (ntfy Studio).
- **Errori tecnici dell'app**: solo diario errori e riga in Home, nessuna notifica (salvo ripetuti 3 volte).
- **Orari silenziosi** 22–7: solo «urgente»; il resto aspetta il riepilogo del mattino.
- **Priorità**: 1 urgente, 2 importante, 3 normale, 4 riepilogo. Un identificativo per evento: se è già partito su un canale non parte sugli altri.
- **Centro notifiche** (nuovo pannello in Altro): stato di ogni canale (collegato/no, ultimo invio), tasto «Prova invio» per canale, tabella tipo → canale modificabile, orari silenziosi, riepilogo mattutino, Ripristina.
Da decidere con Francesco: ok al riepilogo mattutino delle notizie al posto delle singole notifiche? ok a Telegram solo per urgenti?
