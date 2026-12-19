# Super Agente / Rassegna — manuale per chi lavora sull'app (Claude)

App personale di Francesco, tecnico in provincia di Caserta: PWA su GitHub Pages (`docs/`), bot su GitHub Actions (`scripts/`),
Worker Cloudflare «ponte» + ufficio H24 (`replica/ponte-cloudflare.js`). Francesco non è un programmatore: decide lui, Claude costruisce.

## Come parlare con Francesco
- Sempre in **italiano semplice**, niente termini tecnici; frasi intere, risultati prima di tutto.
- Prima di lavori grossi porta **una rosa breve con una raccomandazione** e chiedi quali applicare (gli piace scegliere).
- Quando ha detto sì a qualcosa, fallo tutto e pubblica: non richiedere conferme per ogni passo.
- Se deve fare lui un passo (Cloudflare, chiavi, Telegram) dagli i passi numerati, uno per riga, con i nomi esatti dei tasti.

## Lavorare con ambizione (dal post di F. Rieseberg, scelto da Francesco l'8/12)
- **Il risultato, non il compito**: quando Francesco chiede una cosa, chiediti (e se serve chiedigli) «cosa vuoi che succeda dopo?» e proponi anche la versione più ambiziosa che serve quel risultato (es. non «correggi questo errore» ma «l'app non deve più rompersi così»).
- **Più profonda, non più lunga**: fai il lavoro come il migliore del mestiere, parti dai dati veri, metti in dubbio le ipotesi.
- **Mai giudicarti da solo**: il giudice sono le prove automatiche (`replica/test/`), non la tua parola. Per i tecnici dell'app vale lo stesso: il controllore è sempre un'IA diversa (`evita`), e la prova del funzionario fa da «squadra rossa».
- **Squadra di mestieri diversi**: per le idee nuove guarda il problema anche da altri mestieri (commercialista, avvocato, funzionario, cliente diffidente) che *fanno* il lavoro, non che lo recitano.

## Regole che non si toccano
1. **Mai togliere o indebolire la verifica sul web** nei lavori automatici (riunioni, avvisi, vantaggi, notizie, studio). `python3 replica/test/guardia_web.py` deve passare.
2. **Solo cose gratuite** e senza carta di credito. I piani a pagamento solo se lo dice lui.
3. **Ordine delle IA**: prima OpenRouter, poi le altre gratuite (Cloudflare, OmniRoute/EXTRA, Groq, Z.ai, Cohere…), **Gemini per ultima**. I documenti allegati possono andare subito a Gemini.
   Dal v224 (scelta di Francesco) OpenRouter è prima solo quando aspetta lui (chat, tasti toccati): i lavori automatici e il Worker la usano per ultima, così le 50 richieste restano per lui. Corsia veloce e gara a 4 s in `rispondiRiserve`.
4. **Dati dei clienti**: all'IA vanno i segnaposto (`{{CLIENTE.NOME}}`…), mai nomi, codici fiscali o indirizzi veri; nelle notifiche ntfy mai il nome del cliente (`titoloAnon`).
5. **Due canali ntfy separati**: 📰 Notizie = secret `NTFY_TOPIC` (script del bot); 🏢 Studio = `topic_avvisi` (app e Worker). Formato unico: `scripts/notifica.py` = `schedaNtfy` = Worker.
6. **Icone**: niente emoji nuove come icone di interfaccia senza aggiungerle alla mappa di `docs/icone.js`.
7. I tecnici sono **consulenti scaltri**: autonomi, studiano da soli, incrociano ogni novità con ogni cliente e propongono la soluzione più conveniente. Si potenziano, non si riducono per risparmiare richieste.
8. Ogni modifica al codice del Worker va su Cloudflare: dal 8/12 lo fa da solo il workflow «Aggiorna il ponte» (`scripts/pubblica_ponte.py`, segreto `CF_API_TOKEN`, `CF_ACCOUNT_ID` facoltativo, tiene collegamenti e data di compatibilità). Dopo il push guarda che quel run sia verde; se i segreti mancano o fallisce, Francesco deve ricopiarlo a mano. Aggiorna sempre la stringa `PONTE_CODICE` in `docs/ponte-codice.js` (dal v420 sta fuori da assistenti.js; rigenera con `JSON.stringify` del file) (è `JSON.stringify` del file, resta come riserva).

## Regole della chat coi tecnici (v206, scelte da Francesco)
1. Quello che Francesco scrive o detta non si tocca mai (niente `A.bozza = ""` se non per il testo appena inviato da lui; `aggiorna()` non ricrea il campo attivo).
2. Una domanda = una risposta: niente catene automatiche di messaggi; colleghi e opportunità sono tasti sotto la risposta (il giro automatico solo con `ass_entrano`).
3. Niente riquadri grandi sopra la chat: l'audio parte dal ▶ nel messaggio; in alto solo una striscia sottile mentre suona; il microfono la chiude.
4. La chat scende da sola solo se lui è già in fondo; altrimenti «↓ nuovi».
5. Mentre lo studio lavora: una sola riga «sta scrivendo… ■ Ferma», e può scrivere/inviare (va in coda).

## Dove sta cosa
- `docs/assistenti.js` lo Studio (tecnici, pratiche, chat, IA, ufficio H24); `docs/app.js` notizie e caricamento dati (`VERSIONE_APP`);
  `docs/locale.js` IA sul telefono (transformers.js, web-llm); `docs/whisper.js` dettatura; `docs/mappa.js` mappa e catasto.
- `docs/data/*.json` li scrivono i bot: non modificarli a mano. Bot principali: `fetch.py` (notizie), `sentenze.py` (TAR/CdS),
  `sentinelle.py` (pagine degli enti senza notizie, ogni 3 ore, stato nella cache di Actions), `agenti.py`, `notifica.py` (formato ntfy).
- Pannelli di Altro in file propri: `schede.js`, `rete.js`, `sentinelle.js` (aggiungili anche a `SHELL` in `docs/sw.js`).
- v209: `p.obiettivo` (obiettivo del cliente, riga «OBIETTIVO:» dei tecnici), `p.funz` (prova del funzionario: `cervelloFunzionario`, anche nel Worker con `sisFunz`/`fzDom`), secondo parere in chat (`serveParere`, `ass_parere`), traguardi misurati (`ass_traguardi`, `misureTraguardi`).
- Il «capo dei tecnici» (`capoGiro`, `pagellaTecnici` in assistenti.js) dà `p.prio` 1-3 e allarga `p.team`: l'ufficio H24 segue `prio`.
- `replica/lavoro.md` diario di ogni versione: aggiungi sempre un blocco.
- `replica/elenco-da-fare.md` elenco unico di TUTTE le idee, piccolezze e proposte (stato, priorità, fonte): aggiornalo a ogni versione, non perdere nessuna voce (voluto da Francesco l'11/12).
- Tutte le prove insieme: `python3 replica/test/tutte.py` (avvia da solo i server; accetta pezzi di nome per lanciarne alcune). Test: `replica/test/e2e/*.py` (playwright, server `cd docs && python3 -m http.server <porta>` sulla porta scritta in cima al test),
  `replica/test/worker/*.mjs` (Worker in node con KV e fetch finti).
- v212 Telegram (tutto nel Worker, `tgPiu`/`tgTasto`/`tgMedia`): menu a tasti, tecnico a scelta (`tg_fig`, «Ingegnere: …») con ricerca web e fonti, ⏰ promemoria (`quandoDa` capisce le date SENZA IA, `tg_prom`, secondo Cron `*/5 * * * *` = giro leggero), 📸📄 foto/documenti (`tg_media`, l'app li scarica da `/studio/file?m=`), ➕ nuovo cliente (il testo non va all'IA; l'app usa `annota` per la rubrica), 🌙 resoconto alle 19 (`seraTg`). Nell'app: `daTelegram` (un ritiro alla volta, `A.tgRit`), `ass_tg_sosp` (file senza pratica).
- v216 🤝 Amico di fiducia (Rubrica): `studiaAmico`/`amiciGiorno`/`schedaAmico`, dati in `c.amico` (anonimo, «[cliente]»), `c.amicoFig`, `anonCliente`; segue la PERSONA in tutto, il titolare legge sempre prima. v219: anche nel Worker (`amiciH24`, KV `amici_ris`/`amici_st`; app `preparaAmico`/`applicaAmico`).
- Worker: rotte `/studio/*` (ufficio H24, password x-studio), `/cf/*` (IA di Cloudflare), `/aeree` (foto storiche Geoportale, solo GetMap), `/tg/<segreto>` (webhook Telegram).
- Mai aggirare i blocchi anti-robot dei siti (403/428) con lettori o proxy esterni: se una pagina non si legge, si dice.

## Strumenti di controllo (v210, scelti da Francesco l'8/12)
- Skill: `trova-la-causa` (prima di correggere, da superpowers), `prova-prima-di-dire-fatto` (prima di dire «fatto», da superpowers),
  `revisione-separata` (un aiutante separato legge le modifiche prima di pubblicare, da gstack).
- Guardia `.claude/hooks/guardia.py` (da gstack /careful): blocca push forzati, `rm -r` su cartelle dell'app, cancellazioni via API e modifiche a mano di `docs/data`. Prova: `replica/test/guardia_comandi.py`.
- A ogni push: workflow «Controllo app» (ESLint solo errori veri + `replica/test/controlli_base.py` + guardie) e «Sicurezza (CodeQL)»;
  poi «Salute app» apre l'app vera su Pages e ne misura la velocità (`scripts/salute_app.py`). Se qualcosa è rosso Francesco riceve una notifica: correggi subito.
- App v210: memoria a strati (`p.strati`, `stratiPratica`, `cercaStoria`, `ass_strati`), «Leggi questa pagina» (`leggiPagina`, rotta `/leggi` del Worker con l'associazione Browser Run «BROWSER», `ass_browser_ok`),
  calendario del mese nell'Agenda (`calendarioMese`), modelli di pratica (`MODELLI_PRATICA`, `applicaModello`), sentinelle con obscura (versione normale, MAI stealth) e foto-prova in `docs/data/foto-sentinelle` (max 40).

## Pubblicare
Usa la skill `pubblica-versione` (`.claude/skills/pubblica-versione/SKILL.md`). In breve: controlla il numero su main,
alza la versione in 3 posti, prove, diario, commit su main, `dopo_pubblicazione.py`.

## Ecosistema e design system (v351-v356, scelte di Francesco 13/12)
- **Ogni funzione nuova** (riga di Altro, riquadro, scheda) deve avere: nome, icona (già nella mappa di `docs/icone.js`), area in `altro.js`, parole di ricerca in `PAROLE` di `docs/funzioni.js`, apertura dalla barra universale, agganciabile alla Home, widget se ha numeri/stati, collegamenti (`collegati.js`), e rispettare «riservato = mai online». La prova `replica/test/e2e/funzioni.py` controlla le regole.
- **Niente funzioni tolte da regole di presentazione**: se una scelta cambia forma (chip → foglio con ricerca, `scelte.js`) ogni voce resta raggiungibile. Ogni personalizzazione ha anteprima dal vivo e Applica/Annulla/Ripristina.
- **Grafica**: token in fondo a `docs/style.css` (scala di Fibonacci 5-8-13-21-34, raggi 8-13-21-34, testo 13-16-21-34, altezze 34/55/89); testo allineato a sinistra con margini costanti, icone centrate nel loro contenitore; vetro con `--vetro`/`--blur`. Conferme, fogli e avvisi solo da `docs/popup.js` (mai `confirm()` del browser: è già sostituita). Elenchi di scelte: ≤4 segmenti, ≤14 a capo, oltre foglio con ricerca.

## Regole di presentazione (v370, scelte di Francesco 13/12)
- **Popup, menu e fogli si aprono CENTRATI** (orizzontale e verso il centro dello schermo), mai laterali: `#lp-menu` (pressione.js `posiziona`), `.pp-ov` (popup.js, anche il «foglio» è una carta centrata). Fanno eccezione solo i pannelli a pagina intera (`.sk-ov`) e i fogli di personalizzazione con anteprima dal vivo (`#qui-ov`, `#wd-ov`, `#ic-ov`, `#ly-ov`, `#sm-ov`).
- **Niente lampi di colore**: i cambi di stato/colore dei pulsanti e dello sfondo sono istantanei (solo `transform` si anima). Non aggiungere `transition` su background/color/filter.
- Menu a pressione: intestazione «Stai modificando» + nome, poi azioni a riquadro.
- **Indietro**: un solo gestore (`docs/indietro.js` + `navPila` in app.js). Nuovi pannelli con id `…-ov` si chiudono da soli; se hanno stato da annullare vanno in `CHIUSURE`.
- **Niente si elimina davvero**: ciò che si toglie va registrato in `docs/nascosti.js` (scheda «Tolti»).

## Regole di prestazione (v376, scelte di Francesco 13/12: «regole su qualsiasi cosa»)
- Nessun lavoro ripetuto a pagina nascosta: ogni `setInterval`/timer di avvio ha `if (!document.hidden)`.
- Un osservatore (`MutationObserver`) su tutta la pagina è sempre smorzato (timer/rAF); solo icone.js, scelte.js, motore.js sono liberi (evitano il lampo).
- Un testo si scompone una sola volta (`parole()` ha la memoria); una ricerca non usa più di 30 parole (`cerca()`); i lavori a pagina lunga con IA locale solo se i dati sono cambiati.
- Prova: `replica/test/e2e/prestazioni.py` (CPU 4 volte più lenta, dati simulati). Non aggiungere timer o osservatori senza farla passare.

## Interruttore Modifica (v381, scelta di Francesco 13/12)
- `docs/modo-modifica.js`: `window.EdOn()`; OFF (di base) = schermate statiche (niente ＋ Aggiungi/Modifica, trascinamento, menu a pressione, cursori); ON = si personalizza tutto e compaiono profili/cose di fabbrica nascosti (classe `ed-on` su html). Ogni nuovo controllo di personalizzazione va nascosto in OFF (CSS `html:not(.ed-on)`) e le prove che modificano devono impostare `ed_on=1`. Eliminare cose proprie: sempre `Popup.conferma`.
- v382 conferma su ogni cancellazione: `docs/conferma-elimina.js` (elenco `ELIMINA`/`NO`). Nuovo tasto che elimina = aggiungere il suo `data-…` in ELIMINA; la prova `conferma_elimina.py` fallisce se un attributo con del/canc/via/togli/azzera/vuota non è in elenco.

## Radar come store (v427-v428, scelte di Francesco 19/12)
- `docs/registro-repo.json` è il registro condiviso: **ogni volta che Francesco mi manda repo da valutare, a fine valutazione lo aggiorno io** (`scartate` con motivo e nota, `valutate` con giudizio, `voci` se integrate con `stato` inserita|parziale, `in_arrivo` per le idee approvate) e pubblico: l'app mostra tutto da sola, Francesco non deve ritrovare la chat. Gli stati che tocca lui stanno nel telefono (`radar_stati`). Il bot del Radar gira ogni giorno; «nuovo» = visto da meno di 7 giorni (`prima` in radar.json). Prova `radar_store.py`.
