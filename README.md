# Super Agente / Rassegna

App personale (installabile su Android, anche senza internet per le parti locali) per un tecnico dell'edilizia e delle professioni
in provincia di Caserta. Nata come rassegna delle novità normative, oggi è uno **studio con tecnici virtuali**, una mappa, strumenti di calcolo
e bot che lavorano da soli. Tutto gratuito, senza carta di credito, pensato per essere usato dal telefono.

## Le tre parti
- **L'app** (`docs/`, PWA su GitHub Pages): notizie, Home con riquadri e comandi vocali, Studio con i tecnici e le pratiche, mappa e catasto, Altro con tutti gli strumenti.
- **I bot** (`scripts/` + `.github/workflows/`, GitHub Actions): leggono fonti e portali e scrivono i dati in `docs/data/` (non si modificano a mano).
- **Il ponte** (`replica/ponte-cloudflare.js`, Cloudflare Worker gratuito): collega le IA che bloccano il browser, fa lavorare l'ufficio H24 e il bot Telegram anche ad app chiusa.

## Cosa c'è nell'app
- **Home**: riquadri (giornata, pratiche da seguire, scadenze, notizie, IA, salute), barra «chiedi o comanda» con microfono e profili Lavoro / Cantiere / Risparmio.
- **Notizie**: filtro per aree, doppio controllo anti-bufala, vicende (notizie raggruppate), norme e sentenze (TAR/CdS), appalti, bandi.
- **Studio**: tecnici di tanti mestieri (geometra, ingegnere, avvocato, notaio, consulente finanziario…), pratiche con fatti, compiti, cronoprogramma e bacheca, chat, memoria a strati, ufficio H24, amico di fiducia, dossier a più tecnici.
- **Mappa**: catasto, vincoli, piani, strati (carburanti, colonnine, confini), rilievo col GPS, tavola di inquadramento, zone satellite senza internet; confini dei Comuni di tutta Italia (caricati solo dove guardi), zona sismica e climatica.
- **Altro** (strumenti): Biblioteca PDF, Scanner, Norme, Catalogo strumenti, Pianificazione e ore, Calcolatori (oltre 50), Registri del mestiere e preventivi, Regole automatiche, Cassaforte delle chiavi, Rapporto di zona, Confronto in tabella, Sopralluogo a voce, Mappe senza internet, Verifiche, Radar delle tecnologie (con classi A/B/C/D), Sentinelle, **Incarichi** (un compito complesso diviso in passi con controllore), **Cantiere** (imprese, mezzi, giornale, SAL, rapporto con foto), **Persona e famiglia**, **Contratti** (date, importi, clausole), **Testo in tabella** (anche da foto), Missioni, Backup completo, Wiki della Biblioteca (norme, sentenze, Comuni), Approvazioni, Finanza, registri di personale e scadenze dell'azienda.
- **IA**: prima quelle gratuite online (OpenRouter e le altre), Gemini per ultima; un modello sul telefono come riserva (esami settimanali delle IA, punteggio per mestiere); modalità riservata (niente esce dal telefono). I dati dei clienti vanno all'IA solo come segnaposto.

## Come si installa (una volta sola)
1. **Pages**: Settings → Pages → Source: *Deploy from a branch* → `main` / `/docs`.
2. **Notifiche**: app *ntfy* da Play Store, due argomenti con nomi lunghi e casuali: 📰 Notizie = secret `NTFY_TOPIC`; 🏢 Studio = impostato nell'app (`topic_avvisi`).
3. **Facoltativi** (secret di Actions): `ANTHROPIC_API_KEY` (riassunti normativi), `CF_API_TOKEN` e `CF_ACCOUNT_ID` (aggiornano da soli il ponte su Cloudflare).
4. Le chiavi delle IA si inseriscono nell'app (Studio → 🔑) e restano sul telefono; si possono proteggere in Altro → Cassaforte delle chiavi.
5. Apri `https://<utente>.github.io/super-agente/` con Chrome → menu ⋮ → *Installa app*.

## Regole che non si toccano
Mai togliere la verifica sul web dai lavori automatici · solo cose gratuite · mai nomi o codici fiscali dei clienti all'IA o nelle notifiche · le notifiche hanno due canali separati · i blocchi anti-robot dei siti non si aggirano. L'elenco completo è in `CLAUDE.md`.

## Per chi lavora sull'app
- `CLAUDE.md` manuale di lavoro · `replica/lavoro.md` diario di ogni versione · `replica/elenco-da-fare.md` elenco unico di tutte le idee con lo stato.
- Pubblicare: skill `pubblica-versione` (versione in `docs/sw.js`, `docs/app.js` e nei `?v=` di `docs/index.html`).
- Prove: `replica/test/` (guardie, prove del browser in `e2e/`, prove del ponte in `worker/`); a ogni push girano «Controllo app», «Sicurezza (CodeQL)» e «Salute app».

## Aggiungere o correggere una fonte
Modifica `sources.json` (campo `feed` per un RSS noto, `lista` per la pagina elenco). La scheda **Fonti** dell'app mostra se ogni fonte è attiva, letta in modo approssimativo o non raggiungibile. Le pagine degli enti senza notizie si aggiungono a `scripts/sentinelle.py`.
