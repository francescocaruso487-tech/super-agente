"""Sonda una tantum, terzo giro: governo dalla pagina ufficiale."""
import json, politica as P
h = P.scarica(P.URL_MINISTRI); i = h.find("Giorgia Meloni"); 
import re
for m in list(re.finditer("Giorgia Meloni", h))[:6]: print("##HTML", re.sub(r"\s+", " ", h[max(0,m.start()-300):m.start()+900])); print()
print("@@GOV", json.dumps(P.governo_da_pagina(h), ensure_ascii=False, indent=0))
try: print("@@LEGGI", len(P.leggi_governo()["persone"]))
except Exception as e: print("@@ERR", e)
try: P.leggi_votazioni()
except Exception as e: print("@@VOT", type(e).__name__, e)
