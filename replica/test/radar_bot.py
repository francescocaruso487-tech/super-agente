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
# v265: utilità per l'app
def V(**k): d = dict(nome="a/b", descr="", lingua="", stelle=500, fonte="GitHub", libera=True); d.update(k); return d
u1, p1 = radar.utilita(V(descr="PDF e OCR nel browser, offline, in TypeScript", lingua="TypeScript"))
u2, p2 = radar.utilita(V(descr="Server enterprise con Docker per documenti", lingua="Go"))
u3, p3 = radar.utilita(V(nome="x/Qwen3-30B-Instruct", fonte="Hugging Face", descr="Modello · text-generation", stelle=3))
u4, p4 = radar.utilita(V(nome="x/whisper-base-webgpu", fonte="Hugging Face", descr="Modello · automatic-speech-recognition webgpu", stelle=3))
u5, p5 = radar.utilita(V(descr="catasto italiano nel browser", lingua="JavaScript", libera=False))
ok(u1 >= 75 and any("browser" in x for x in p1) and any("PDF" in x for x in p1), "utilità alta: PDF nel browser, offline (%s %s)" % (u1, p1))
ok(u2 <= 20 and any("server" in x for x in p2), "utilità bassa: serve server e Docker (%s)" % u2)
ok(u3 <= 10 and any("troppo grande" in x for x in p3), "modello da 30 miliardi: troppo grande per il telefono (%s)" % u3)
ok(u4 > u3 + 40, "modello piccolo per il browser vale molto più del gigante (%s contro %s)" % (u4, u3))
ok(u5 < radar.utilita(V(descr="catasto italiano nel browser", lingua="JavaScript"))[0], "senza licenza libera l'utilità scende")
ok(radar.utilita(V(descr="scraper headless con puppeteer", lingua="TypeScript"))[0] < u1 - 20, "scraper con browser senza testa non è «nel browser»")
radar.FORNITORI = {"GitHub": lambda q, t: [radar._norm("GitHub", "a/pdf", "u", "PDF OCR nel browser offline", 900, "MIT", "2026-12-10", "TypeScript"), radar._norm("GitHub", "a/srv", "u", "server docker enterprise", 900, "MIT", "2026-12-10", "Go")]}
radar.AREE = {"PDF, documenti e ricerca": ["q"]}
radar.main(); j = json.loads(radar.FILE.read_text())
ok(j["voci"][0]["nome"] == "a/pdf" and "perche" in j["voci"][0] and j["voci"][0]["voto"] > j["voci"][1]["voto"], "le voci sono in ordine di utilità, con il perché")
ok(j["consigliati"] == ["a/pdf"], "i consigliati sono solo quelli utili e liberi (%s)" % j.get("consigliati"))
sys.exit(1 if bad else 0)
