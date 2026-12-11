# v232: connettore universale del Radar: fornitori con risposte finte, un fornitore che sbaglia non ferma gli altri, niente voci senza licenza.
import json, sys, os, tempfile
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "scripts"))
import radar
from pathlib import Path
bad = 0
def ok(c, m):
    global bad
    print(("OK  " if c else "KO  ") + m); bad += (not c)
def gh(q, t): return [radar._norm("GitHub", "a/b", "u", "d", 500, "MIT", "2026-12-10")]
def gl(q, t): raise RuntimeError("giù")
def cb(q, t): return [radar._norm("Codeberg", "x/y", "u", "d", 40, "Apache-2.0", "2026-12-09"), radar._norm("Codeberg", "n/l", "u", "d", 40, "?", "2026-12-09")]
def hf(q, t): return [radar._norm("Hugging Face", "m/z", "u", "Modello", 90, "mit", "2026-12-01")]
radar.FORNITORI = {"GitHub": gh, "GitLab": gl, "Codeberg": cb, "Hugging Face": hf}
radar.AREE = {"IA sul telefono": ["q"], "Mappe e catasto": ["q"]}
radar.time.sleep = lambda s: None
d = Path(tempfile.mkdtemp()); radar.FILE = d / "radar.json"
radar.main()
j = json.loads(radar.FILE.read_text())
nomi = {v["nome"]: v for v in j["voci"]}
ok(set(nomi) == {"a/b", "x/y", "m/z"}, "voci di GitHub, Codeberg e Hugging Face; la senza licenza è scartata: " + str(sorted(nomi)))
ok(j["errori"] == 2, "GitLab giù contato come errore ma senza fermare il giro (%s)" % j["errori"])
ok(nomi["m/z"]["aree"] == ["IA sul telefono"], "Hugging Face solo nelle aree dei modelli")
ok(all("salute" in v and "fonte" in v for v in j["voci"]), "ogni voce ha fonte e salute")
ok(nomi["a/b"]["salute"] > nomi["x/y"]["salute"], "salute: più stelle e più recente vale di più")
radar.FORNITORI = {"GitHub": gl}
t = radar.FILE.read_text(); radar.main()
ok(radar.FILE.read_text() == t, "se nessuno risponde i dati di prima restano")
sys.exit(1 if bad else 0)
