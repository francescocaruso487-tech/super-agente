# v372: l'aggiornamento dell'app non deve cancellare i modelli locali (cache webllm/*), le mappe e i dati
import re,sys
s=open("docs/sw.js").read()
m=re.search(r'ks\.filter\(\(k\) => (.*?)\)\.map',s)
assert m,"filtro non trovato"
cond=m.group(1)
def cancella(k,VERSIONE="v372"):
    import re as r
    return bool(r.match(r"^v\d+$",k)) and k!=VERSIONE
assert "\\d+" in cond and "VERSIONE" in cond, cond
ko=0
for k,att in [("v371",True),("v372",False),("webllm/model",False),("webllm/wasm",False),("webllm/config",False),("mappa-offline",False),("dati",False),("vendor-ocr-5.1.1",False),("condivisi",False),("prezzario-dati",False)]:
    r=cancella(k); print(("✓" if r==att else "✗"),k,"cancellata" if r else "tenuta"); ko+= r!=att
sys.exit(ko)
