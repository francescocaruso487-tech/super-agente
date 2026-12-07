---
name: sistema-sentinelle
description: Controlla quali pagine delle sentinelle non rispondono e corregge gli indirizzi rotti in scripts/sentinelle.py.
---

# Sistemare le sentinelle rotte

1. Leggi lo stato: `git pull` e poi
   `python3 -c "import json;d=json.load(open('docs/data/sentinelle.json'));[print(k,p['err']) for k,p in d['pagine'].items() if not p['ok']]"`
2. Dividi gli errori:
   - **NameResolution / 404 / «link non trovato nella home»**: indirizzo sbagliato o sito rifatto → cerca quello nuovo con la ricerca web e
     aggiorna `url` (anche come lista di alternative) o la regex `segui`.
   - **timeout / Connection reset**: spesso temporaneo; se dura più di 3 giri, prova l'indirizzo senza `www` o con il percorso della pagina.
   - **403 / 428 / «pagina fatta in JavaScript»**: il sito blocca i robot o si carica solo nel browser. **Non aggirarlo.** Cerca un feed RSS
     ufficiale o una pagina alternativa dello stesso ente; se non c'è, lascia la pagina (resta 🔴 nel pannello) e dillo a Francesco.
3. Per provare un indirizzo usa una sonda su GitHub Actions (il sandbox non raggiunge i siti della PA): modello in
   `.github/workflows/sonda-aeree.yml` + `scripts/sonda_aeree.sh`, risultati in `replica/sonde/`.
4. Commit e push: il workflow «Sentinelle» riparte da solo. Controlla il log (`Pagine controllate: X/Y`) e riferisci a Francesco
   in una riga quante pagine rispondono adesso.
