---
name: pubblica-versione
description: Pubblica una nuova versione dell'app Super Agente su GitHub Pages senza errori (numero, prove, diario, controllo online).
---

# Pubblicare una versione dell'app

1. **Numero**: `git fetch --depth=5 origin main` e leggi `VERSIONE_APP` in `git show origin/main:docs/app.js`.
   Un altro thread può aver già pubblicato: la tua versione è quella su main + 1. Se lavori su una copia vecchia, fai rebase su `origin/main` prima.
2. **Alza la versione in 3 posti**: `docs/sw.js` (`VERSIONE = "vNNN"`), `docs/app.js` (`VERSIONE_APP = "NNN"`), tutti i `?v=` in `docs/index.html`.
   Se aggiungi un file JS nuovo: mettilo in `index.html` con `?v=` e nella lista `SHELL` di `docs/sw.js`. Le librerie pesanti vanno in `docs/vendor/` (cache separata).
3. **Prove**:
   - `node -e "new Function(require('fs').readFileSync('docs/assistenti.js','utf8'))"` (e gli altri file toccati) per la sintassi;
   - `python3 replica/test/guardia_web.py` (obbligatoria: la verifica web non si perde mai);
   - il test e2e della funzione nuova (scrivine uno in `replica/test/e2e/`, con IA finte via `ctx.route`) e quelli vicini;
   - se tocchi il Worker: `node replica/test/worker/*.mjs`.
   - sempre (v210): `python3 replica/test/controlli_base.py` (versione nei 3 posti, file in SHELL, PONTE_CODICE uguale, bot che si avviano)
     ed ESLint come in `.github/workflows/controllo.yml` (`cd .github/lint && npm i --no-save eslint@9 globals@16`, poi dalla radice
     `.github/lint/node_modules/.bin/eslint -c .github/lint/eslint.config.mjs docs replica/ponte-cloudflare.js`).
3b. **Revisione separata** (v210, da gstack): usa la skill `revisione-separata` e correggi il «DA CORREGGERE».
   Per dire «fatto» segui `prova-prima-di-dire-fatto`; se qualcosa si rompe, `trova-la-causa`.
   Già rotti prima di v200 (non sono colpa tua): `faldone.py`, il controllo «Priority 5» di `idee_ecc.py`.
   I test che salvano schermate cambiano `replica/screens/*.png`: rimettili com'erano (`git checkout replica/screens`) se non servono.
4. **Diario** (e aggiorna `replica/elenco-da-fare.md`: stato e versione delle voci toccate, voci nuove): aggiungi in fondo a `replica/lavoro.md` un blocco `## vNNN (data) — titolo` con cosa è cambiato, nomi delle chiavi localStorage nuove e test,
   più la riga «Controlli fatti:» della revisione separata.
5. **Commit su main** con le righe di attribuzione richieste dalla sessione, poi push (`git -c push.negotiate=true push origin HEAD:main`).
6. **Controllo online**: `python3 replica/test/dopo_pubblicazione.py NNN` (github.io è spesso bloccato dalla rete della sessione: lo script controlla Pages via `gh` e prova la copia locale).
6b. **Controllo app** (v210): dopo il push gira da solo il workflow «Controllo app» (e «Sicurezza (CodeQL)»). Guarda che sia verde:
   `gh api "repos/francescocaruso487-tech/super-agente/actions/runs?per_page=10" --jq '.workflow_runs[] | [.name, .status, .conclusion, .head_sha[0:7]] | @tsv'`.
   Se è rosso Francesco riceve una notifica: correggi subito.
7. Se hai aggiunto un workflow: controlla il primo giro con `gh api repos/francescocaruso487-tech/super-agente/actions/runs?per_page=5`.
8. **Messaggio a Francesco**: cosa cambia per lui in italiano semplice e, se serve, i suoi passi (es. ricopiare il codice del ponte su Cloudflare).
