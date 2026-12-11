#!/usr/bin/env python3
"""Esplora ahmeabd/italia-corpus (MIT/dati pubblici): elenca le cartelle e i file che parlano di edilizia, per costruire scripts/norme.py."""
import os, re, sys, requests
H = {"Accept": "application/vnd.github+json", "User-Agent": "SuperAgente-norme/1.0"}
if os.environ.get("GITHUB_TOKEN"): H["Authorization"] = "Bearer " + os.environ["GITHUB_TOKEN"]
R = "https://api.github.com/repos/ahmeabd/italia-corpus"
def get(u): r = requests.get(u, headers=H, timeout=60); r.raise_for_status(); return r.json()
t = get(f"{R}/git/trees/HEAD")
print("RADICE:", [(x["path"], x["type"]) for x in t["tree"]])
cerca = re.compile(r"380|edili|42-2004|paesagg|36-2023|appalti|152-2006|ambient|catast|urbanist|1150|1444|1086|prevenzione incendi|sismic", re.I)
for x in t["tree"]:
    if x["type"] != "tree": continue
    try:
        s = get(f"{R}/git/trees/{x['sha']}")
    except Exception as e:
        print("!!", x["path"], e); continue
    nomi = [y["path"] for y in s["tree"]]
    print(f"== {x['path']}: {len(nomi)} voci{' (TRONCATO)' if s.get('truncated') else ''}; esempio: {nomi[:2]}")
    for n in nomi:
        if cerca.search(n): print("   ", n)
