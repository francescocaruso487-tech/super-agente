#!/bin/bash
# Sonda una tantum (v227), quinto giro: tipi di avviso ANAC e come sono fatti gli esiti (richieste normali, nome dell'app)
python3 - <<'PY'
import json, urllib.request, collections
def get(u):
    r = urllib.request.urlopen(urllib.request.Request(u, headers={"Accept": "application/json", "User-Agent": "SuperAgente-sonda/1.0"}), timeout=90)
    return json.load(r)
for size in (500, 200, 100):
    try:
        d = get(f"https://pubblicitalegale.anticorruzione.it/api/v0/avvisi?dataPubblicazioneStart=01/12/2026&dataPubblicazioneEnd=01/12/2026&page=0&size={size}")
        print("size ok", size, "tot", d.get("totalElements"), "n", d.get("numberOfElements")); break
    except Exception as e: print("size", size, "errore", e)
C = d["content"]; print(collections.Counter((x.get("tipologia"), x.get("codiceScheda")) for x in C).most_common(30))
print(collections.Counter(i.get("luogo_nuts") for x in C for t in x.get("templates") or [] for s in t["template"].get("sections", []) for i in s.get("items", []) or []).most_common(15))
es = [x for x in C if x.get("tipologia") != "BANDI"][:1]
print(json.dumps(es, ensure_ascii=False)[:6000])
camp = [x for x in C if "Caserta" in json.dumps(x, ensure_ascii=False)][:1]
print("CASERTA", json.dumps(camp, ensure_ascii=False)[:3000])
PY
