#!/usr/bin/env python3
"""🛰️ Radar dei repo (v230, idea 5 delle proposte ChatGPT scelta da Francesco l'11/12: «l'evoluzione dell'app con nuovi repo»).

Ogni lunedì il bot cerca su GitHub (API di ricerca, con il GITHUB_TOKEN del workflow, gratis) i progetti open source
attivi nell'ultimo mese che potrebbero servire all'app, divisi per area (IA sul telefono, PDF e documenti, mappe e catasto,
BIM, voce, edilizia...). Scrive docs/data/radar.json: per ogni repo nome, descrizione, stelle, licenza, ultimo aggiornamento,
se è NUOVO rispetto ai giri precedenti e se la licenza è libera (MIT, Apache, BSD...). Niente installazioni automatiche:
Francesco li vede in Altro → Radar e chiede a Claude di valutare quelli che gli piacciono (skill nuova-idea-app).
Se GitHub non risponde NON si sovrascrive nulla.
"""
import json
import os
import sys
import time
from datetime import datetime, timedelta, timezone
from pathlib import Path

import requests

DATA = Path(__file__).resolve().parent.parent / "docs" / "data"
FILE = DATA / "radar.json"
API = "https://api.github.com/search/repositories"
LIBERE = {"MIT", "Apache-2.0", "BSD-2-Clause", "BSD-3-Clause", "ISC", "MPL-2.0", "Unlicense", "0BSD", "CC0-1.0", "Zlib"}
# già dentro l'app: non serve segnalarli
USATI = {"mlc-ai/web-llm", "huggingface/transformers.js", "mozilla/pdf.js", "naptha/tesseract.js", "hopding/pdf-lib", "openlayers/openlayers",
         "thatopen/engine_web-ifc", "thatopen/engine_components", "sheetjs/sheetjs", "xenova/transformers.js", "h4ad/obscura"}
AREE = {
    "IA sul telefono": ["webgpu llm", "transformers.js", "web-llm", "wllama", "llm webgpu inference"],
    "PDF, documenti e ricerca": ["pdf javascript browser", "ocr browser javascript", "document scanner javascript", "rag browser local", "pdf table extraction"],
    "Mappe e catasto": ["openlayers", "pmtiles", "catasto", "cadastre", "geoportale italia"],
    "BIM e 3D": ["ifc viewer web", "bim javascript", "point cloud web viewer"],
    "Voce": ["whisper webgpu", "text to speech browser", "speech recognition browser"],
    "Edilizia e professioni": ["edilizia", "building permit ai", "construction estimating", "fatturazione elettronica"],
    "IA gratuite e agenti": ["free llm api", "llm gateway"],
}


def cerca(q, token, giorni=30):
    dal = (datetime.now(timezone.utc) - timedelta(days=giorni)).strftime("%Y-%m-%d")
    h = {"Accept": "application/vnd.github+json", "User-Agent": "SuperAgente-radar/1.0"}
    if token:
        h["Authorization"] = "Bearer " + token
    r = requests.get(API, params={"q": f"{q} pushed:>{dal} stars:>30 archived:false", "sort": "stars", "order": "desc", "per_page": 8}, headers=h, timeout=30)
    if r.status_code == 403 and "rate" in r.text.lower():
        time.sleep(30)
        r = requests.get(API, params={"q": f"{q} pushed:>{dal} stars:>30 archived:false", "sort": "stars", "order": "desc", "per_page": 8}, headers=h, timeout=30)
    r.raise_for_status()
    return r.json().get("items", [])


def main():
    token = os.environ.get("GITHUB_TOKEN", "")
    vecchio = {}
    if FILE.exists():
        try:
            vecchio = json.loads(FILE.read_text(encoding="utf-8"))
        except Exception:
            vecchio = {}
    visti = set(vecchio.get("visti", []))
    trovati, errori = {}, 0
    for area, qs in AREE.items():
        for q in qs:
            try:
                for it in cerca(q, token):
                    nome = it.get("full_name", "")
                    if not nome or nome.lower() in USATI or it.get("fork"):
                        continue
                    lic = ((it.get("license") or {}).get("spdx_id")) or "?"
                    if lic == "?":
                        continue  # senza licenza non si può usare (e spesso sono pagine civetta per scaricare programmi)
                    x = trovati.setdefault(nome, {
                        "nome": nome, "url": it.get("html_url", ""), "descr": (it.get("description") or "")[:220], "stelle": it.get("stargazers_count", 0),
                        "licenza": lic, "libera": lic in LIBERE, "lingua": it.get("language") or "", "agg": (it.get("pushed_at") or "")[:10],
                        "creato": (it.get("created_at") or "")[:10], "aree": [], "nuovo": nome not in visti and bool(visti)})
                    if area not in x["aree"]:
                        x["aree"].append(area)
            except Exception as e:  # una ricerca fallita non ferma il giro
                errori += 1
                print(f"⚠️ {q}: {e}", file=sys.stderr)
            time.sleep(2.5)  # limite della ricerca: 30 al minuto
    if not trovati:
        print("Radar: GitHub non ha risposto, tengo i dati di prima")
        return 0
    voci = sorted(trovati.values(), key=lambda x: (not x["nuovo"], -x["stelle"]))
    out = {"aggiornato": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"), "errori": errori, "voci": voci,
           "visti": sorted(visti | set(trovati))[-3000:]}
    FILE.write_text(json.dumps(out, ensure_ascii=False, indent=0), encoding="utf-8")
    print(f"Radar: {len(voci)} repo, {sum(1 for v in voci if v['nuovo'])} nuovi, {errori} ricerche fallite")
    return 0


if __name__ == "__main__":
    sys.exit(main())
