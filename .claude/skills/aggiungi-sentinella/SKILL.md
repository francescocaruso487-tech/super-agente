---
name: aggiungi-sentinella
description: Aggiunge a scripts/sentinelle.py una o più pagine di enti da sorvegliare (albo, modulistica, bandi) quando Francesco chiede una fonte nuova.
---

# Aggiungere una sentinella o una pagina

1. Cerca l'indirizzo ufficiale della pagina con la ricerca web (sito dell'ente, non aggregatori). Se l'ente cambia spesso indirizzo,
   usa la home come `url` e una regex `segui` sul testo del link (es. `r"albo\s*pretorio|albo on.?line"`): lo script trova da solo la pagina.
2. Se ci sono più indirizzi possibili, metti una **lista** in `url`: lo script tiene il primo che risponde e lo ricorda.
3. Aggiungi la tupla nella sentinella giusta di `SENTINELLE` (id unico, corto, minuscolo con trattini; nome «Ente · cosa»):
   `("id", "Nome", url_o_lista, segui_o_None, filtro)`. Filtro: `EDILE` per gli albi (tanti atti non edilizi), `TUTTO` per pagine già di settore.
   Per una sentinella nuova: `("id", "Nome", "emoji", [pagine])`.
4. Controlla che gli id siano unici:
   `python3 -c "import sys;sys.path.insert(0,'scripts');import sentinelle as s;i=[p[0] for *_,L in s.SENTINELLE for p in L];print(len(i),len(set(i)))"`
5. Commit e push su main: il workflow «Sentinelle» parte da solo (push sullo script). Dopo ~5 minuti leggi il log del job
   (`gh api repos/<owner>/<repo>/actions/runs?...`) e cerca le righe `✗`: la pagina nuova deve rispondere.
6. Il primo giro fa solo da base: le novità arrivano dal secondo (3 ore dopo).

Regole: niente lettori/proxy esterni per pagine che bloccano i robot (403/428) o fatte in JavaScript: si dice a Francesco che non si può
leggere e, se esiste, si usa un feed RSS ufficiale o la stessa notizia da un'altra fonte pubblica.
