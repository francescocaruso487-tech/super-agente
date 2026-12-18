# v210 — controlli veloci che girano da soli a ogni pubblicazione (.github/workflows/controllo.yml) e prima di ogni push.
# Trovano gli errori che in passato hanno rotto l'app senza che nessuno se ne accorgesse:
#  1) numero di versione diverso tra sw.js, app.js e index.html (il telefono resta sulla versione vecchia);
#  2) un file JS caricato da index.html che non esiste o manca dalla lista SHELL di sw.js (l'app offline si rompe);
#  3) PONTE_CODICE in assistenti.js diverso da replica/ponte-cloudflare.js (Francesco ricopia un ponte vecchio);
#  4) script Python dei bot che non si avviano per un errore di scrittura.
# Si lancia senza browser: python3 replica/test/controlli_base.py
import json, pathlib, py_compile, re, sys
R = pathlib.Path(__file__).resolve().parents[2]
D = R / "docs"
KO = []
def ok(c, cosa):
    print(("  ✓ " if c else "  ✗ ") + cosa)
    if not c: KO.append(cosa)
sw = (D / "sw.js").read_text(encoding="utf-8"); app = (D / "app.js").read_text(encoding="utf-8"); idx = (D / "index.html").read_text(encoding="utf-8")
v_sw = (re.search(r'const VERSIONE = "v(\d+)"', sw) or [None, "?"])[1]
v_app = (re.search(r'const VERSIONE_APP = "(\d+)"', app) or [None, "?"])[1]
v_idx = sorted(set(re.findall(r'\?v=(\d+)', idx)))
ok(v_sw == v_app and v_idx == [v_app], f"versione uguale nei 3 posti (sw.js {v_sw}, app.js {v_app}, index.html {v_idx})")
shell = json.loads((re.search(r"const SHELL = (\[[^\]]*\])", sw) or [None, "[]"])[1])
for src in re.findall(r'<script[^>]*src="([^"?]+)', idx):
    if src.startswith("http"): continue
    ok((D / src).exists(), f"{src} esiste")
    ok(src in shell, f"{src} è nella lista SHELL di sw.js (serve per l'app senza rete)")
for f in shell:
    if f in ("./",): continue
    ok((D / f).exists(), f"SHELL: {f} esiste")
a = (D / "assistenti.js").read_text(encoding="utf-8"); w = (R / "replica" / "ponte-cloudflare.js").read_text(encoding="utf-8")
pc = (D / "ponte-codice.js").read_text(encoding="utf-8")
ok(json.dumps(w, ensure_ascii=False) in pc, "PONTE_CODICE in ponte-codice.js uguale a replica/ponte-cloudflare.js")
for py in sorted((R / "scripts").glob("*.py")):
    try: py_compile.compile(str(py), doraise=True); bene = True
    except py_compile.PyCompileError as e: bene = False; print("   ", str(e)[:300])
    if not bene: ok(False, f"scripts/{py.name} si avvia")
# icone: ogni emoji della mappa deve avere il suo disegno (se no l'icona esce vuota)
_ic = (D / "icone.js").read_text(encoding="utf-8")
_I = json.loads(re.search(r"const I = (\{.*?\});", _ic).group(1)); _E = json.loads(re.search(r"const E = (\{.*?\});", _ic).group(1))
ok(all(v in _I for v in _E.values()), "icone.js: ogni emoji ha il suo disegno (%s)" % [k for k, v in _E.items() if v not in _I])
print("TUTTO OK" if not KO else f"FALLITI {len(KO)}: {KO}"); sys.exit(1 if KO else 0)
