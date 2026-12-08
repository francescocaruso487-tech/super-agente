---
name: revisione-separata
description: Da usare prima di ogni pubblicazione (passo 3b di pubblica-versione) per far leggere le modifiche a un revisore separato che cerca errori gravi.
---

# Revisione separata prima di pubblicare

Idea presa da gstack (`/review` e `/gstack-ship`, MIT, Garry Tan): un revisore che **non** ha scritto il codice trova molti più
errori gravi di chi lo ha scritto (nelle loro misure: 78,9% contro 42,2% degli errori piantati). Scelta da Francesco l'8/12 (v210).

## Come
1. Prepara le modifiche: `git diff origin/main -- docs scripts replica/ponte-cloudflare.js .github > /tmp/modifiche.diff`.
2. Lancia **un aiutante separato** (strumento Agent, tipo `general-purpose`) che NON ha visto la conversazione, con questo compito:
   > Sei il revisore dell'app Super Agente (leggi CLAUDE.md del repo). Leggi /tmp/modifiche.diff e i file toccati.
   > Cerca SOLO errori che bloccano: cose che rompono l'app o un bot, dati di Francesco persi o sovrascritti (localStorage, `docs/data`),
   > lavori in parallelo che si pestano (A.attesa, A.lavoro), errori che spariscono senza messaggio, chiavi localStorage nuove non salvate nella copia di sicurezza.
   > Controlla anche le regole di CLAUDE.md: verifica web mai tolta, solo cose gratuite, Gemini ultima, segnaposto al posto dei nomi dei clienti
   > (mai nomi/CF/indirizzi all'IA o nelle notifiche), PONTE_CODICE aggiornato se cambia il Worker, regole della chat (testo mai toccato, niente catene).
   > Per ogni problema: file, riga, perché è grave, come si corregge. Dividi in «DA CORREGGERE» e «DUBBI». Niente stile, niente gusti.
3. Correggi tutto il «DA CORREGGERE» (con la skill `trova-la-causa` se serve). I «DUBBI» valutali tu: se non li correggi, scrivi perché.
4. **Prima di pubblicare guarda anche CodeQL**: `gh api "repos/francescocaruso487-tech/super-agente/code-scanning/alerts?state=open&per_page=20" --jq '.[] | [.rule.severity, .rule.description, .most_recent_instance.location.path] | @tsv'`.
   Gli avvisi nuovi su file che hai toccato vanno corretti o spiegati. Se l'API risponde 403 (la sessione non ha il permesso di leggere gli avvisi),
   guarda almeno che il run «Sicurezza (CodeQL)» sia verde e chiedi a Francesco di aprire Security → Code scanning solo se serve.
5. Nel diario (`replica/lavoro.md`), nel blocco della versione, aggiungi una riga **«Controlli fatti:»** con: prove lanciate e risultato,
   cosa ha trovato il revisore e cosa è stato corretto. È la «ricevuta» della versione (come il PR receipt di gstack).
