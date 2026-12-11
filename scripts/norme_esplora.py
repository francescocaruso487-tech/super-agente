#!/usr/bin/env python3
"""Esplora ahmeabd/italia-corpus: mostra l'inizio di alcuni atti per capire il formato (serve a scripts/norme.py)."""
import os, re, urllib.parse, requests
H = {"Accept": "application/vnd.github+json", "User-Agent": "SuperAgente-norme/1.0"}
if os.environ.get("GITHUB_TOKEN"): H["Authorization"] = "Bearer " + os.environ["GITHUB_TOKEN"]
R = "https://api.github.com/repos/ahmeabd/italia-corpus"
def get(u): r = requests.get(u, headers=H, timeout=60); r.raise_for_status(); return r.json()
def elenco(cart):
    t = get(f"{R}/git/trees/HEAD")
    sha = [x["sha"] for x in t["tree"] if x["path"] == cart][0]
    return [y["path"] for y in get(f"{R}/git/trees/{sha}")["tree"]]
def testo(cart, nome):
    u = "https://raw.githubusercontent.com/ahmeabd/italia-corpus/main/" + urllib.parse.quote(cart) + "/" + urllib.parse.quote(nome)
    r = requests.get(u, timeout=60); r.raise_for_status(); return r.text
for cart, chiave in [("DPR", "edilizia"), ("Testi Unici", "edilizia"), ("Decreti Legislativi", "Codice dei contratti pubblici"), ("Decreti Legislativi", "Norme in materia ambientale")]:
    try:
        L = [n for n in elenco(cart) if chiave.lower() in n.lower()]
        print("==", cart, chiave, L[:8])
        if L:
            t = testo(cart, L[0]); print("LUNGHEZZA", len(t)); print(t[:1800]); print("...ARTICOLI:", re.findall(r"(?m)^.{0,40}Art\.? ?\d+.{0,40}$", t)[:6])
    except Exception as e:
        print("!!", cart, chiave, e)
