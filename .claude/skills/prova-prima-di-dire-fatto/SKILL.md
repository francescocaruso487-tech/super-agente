---
name: prova-prima-di-dire-fatto
description: Da usare SEMPRE prima di dire a Francesco che qualcosa è fatto, corretto, funziona o è pubblicato, e prima di ogni commit o push.
---

# Prova prima di dire «fatto»

Adattata da `verification-before-completion` di obra/superpowers (MIT, © Jesse Vincent). Scelta da Francesco l'8/12 (v210).
Va insieme a «Mai giudicarti da solo» di CLAUDE.md: il giudice sono le prove, non la tua parola.

**Regola di ferro: niente «fatto» senza una prova fresca, lanciata adesso, di cui hai letto il risultato.**

## Il cancello (prima di ogni frase tipo «funziona», «è pubblicato», «corretto»)
1. **Quale comando lo dimostra?** (vedi tabella)
2. **Lancialo adesso**, per intero.
3. **Leggi tutto il risultato**: codice di uscita, quanti ✓ e quanti ✗.
4. **Dice davvero quello che vuoi dire?** Se no, scrivi a Francesco lo stato vero, con il numero di prove fallite.
5. Solo allora dillo, **citando la prova** («9 controlli su 9 superati»).

| Cosa vuoi dire | Prova che serve | Non basta |
|---|---|---|
| L'app non ha errori | `eslint` (vedi `.github/workflows/controllo.yml`) + `python3 replica/test/controlli_base.py` | «ho cambiato solo una riga» |
| La funzione nuova va | il suo test in `replica/test/e2e/` con TUTTO OK | il test di un'altra funzione |
| La verifica web c'è | `python3 replica/test/guardia_web.py` | «non l'ho toccata» |
| Il ponte va | `node replica/test/worker/*.mjs` + `controlli_base.py` (PONTE_CODICE uguale) | il file JS si apre |
| È pubblicato | `python3 replica/test/dopo_pubblicazione.py NNN` + run di «Controllo app» verde | `git push` senza errori |
| Un aiutante (subagente) ha finito | `git diff` che mostra le modifiche | il suo «fatto!» |

## Campanelli d'allarme: fermati
- Stai per scrivere «dovrebbe», «probabilmente», «sembra».
- Stai per dire «Perfetto!» o «Fatto!» prima di aver lanciato la prova.
- Ti fidi di un risultato di prima, di un test parziale o del resoconto di un aiutante.

Se una prova era già rotta prima di te (es. i vecchi test e2e elencati in `pubblica-versione`), dillo chiaramente: non nasconderla e non contarla come superata.
