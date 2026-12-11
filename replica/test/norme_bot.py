# v233: bot delle norme: articoli letti (anche «Articolo N», bis/ter), modifiche vere segnate, primo giro senza modifiche, schema nuovo = ripartenza.
import json, os, sys, tempfile
from pathlib import Path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "scripts"))
import norme
bad = 0
def ok(c, m):
    global bad
    print(("OK  " if c else "KO  ") + m); bad += (not c)
corpo = "Premessa\n\n### Articolo 1. — Principi\nTesto uno [link](x.md) abbastanza lungo.\n\n## Art. 2-bis. — Cose\nTesto due-bis abbastanza lungo qui.\n\n### Articolo 3.\nTesto tre abbastanza lungo qui dentro.\n\n### Articolo 3.\nDuplicato abbastanza lungo qui dentro.\n\n### Art. 4\nabr.\n"
A = norme.articoli(corpo)
ok([a["n"] for a in A] == ["1", "2-bis", "3"], "articoli letti: " + str([a["n"] for a in A]))
ok("link" in A[0]["x"] and "x.md" not in A[0]["x"], "i collegamenti diventano testo")
d = Path(tempfile.mkdtemp()); norme.DATA = d
norme.ATTI = [("t1", "Atto di prova", ["X"], "p", 1, 2000)]
norme.cartelle = lambda: {"X": "sha"}
def fa(art2):
    txt = "---\nnumero: 1\ndata: 2000-01-01\ntitolo: \"P\"\nvigente: true\n---\n" + "".join(f"### Articolo {i}. — T{i}\n{('Testo %d ' % i) * 8}\n\n" for i in range(1, 7)).replace("Testo 2 " * 8, art2)
    norme.trova = lambda *a: ({"numero": "1", "data": "2000-01-01", "titolo": "P", "vigente": "true"}, norme.testa(txt)[1], "X/p.md")
fa("Testo 2 " * 8); norme.time.sleep = lambda s: None
norme.main(); j = json.loads((d / "indice.json").read_text())
ok(j["modifiche"] == [] and j["atti"][0]["articoli"] == 6, "primo giro: 6 articoli e nessuna modifica")
norme.main(); ok(json.loads((d / "indice.json").read_text())["modifiche"] == [], "secondo giro uguale: nessuna modifica")
fa("Testo due CAMBIATO nella nuova versione della legge."); norme.main()
m = json.loads((d / "indice.json").read_text())["modifiche"]
ok(len(m) == 1 and m[0]["art"] == "2" and "CAMBIATO" in m[0]["dopo"] and "Testo 2" in m[0]["prima"], "articolo cambiato segnato col testo di prima e di dopo")
a = json.loads((d / "t1.json").read_text()); a["schema"] = 1; (d / "t1.json").write_text(json.dumps(a))
fa("Testo ancora diverso, riscritto di nuovo del tutto."); norme.main()
ok(json.loads((d / "indice.json").read_text())["modifiche"] == [] or all(x["art"] != "2" for x in json.loads((d / "indice.json").read_text())["modifiche"][1:]), "con lo schema vecchio non si inventano modifiche")
norme.cartelle = lambda: (_ for _ in ()).throw(RuntimeError("giù")); t = (d / "indice.json").read_text(); norme.main()
ok((d / "indice.json").read_text() == t, "corpus giù: i dati restano")
sys.exit(1 if bad else 0)
