#!/bin/bash
# Sonda una tantum (v227): prova del bot appalti su 1 giorno
pip install -q requests
python3 scripts/appalti.py 1 || true
python3 - <<'PY'
import json, collections
d = json.load(open("docs/data/appalti.json"))
A = d["avvisi"]; print("tot", len(A), "letti", d["letti_ultimo_giro"], "errori", d["errori_ultimo_giro"])
print(collections.Counter((a["prov"], a["t"]) for a in A).most_common(20))
for a in A[:4]: print(json.dumps(a, ensure_ascii=False)[:700])
import os; print("bytes", os.path.getsize("docs/data/appalti.json"))
PY
