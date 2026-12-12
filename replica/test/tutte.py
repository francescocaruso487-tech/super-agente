#!/usr/bin/env python3
"""Lancia TUTTE le prove (v287): guardie, controlli, prove del browser (e2e) e del Worker.
Ogni prova e2e ha la sua porta scritta dentro (localhost:NNNN): il server si avvia da solo.
Uso: python3 replica/test/tutte.py [parte-del-nome ...]   (senza nomi lancia tutto; --veloce salta quelle >60 s)"""
import os, re, subprocess, sys, time, glob
QUI = os.path.dirname(os.path.abspath(__file__)); RADICE = os.path.dirname(os.path.dirname(QUI)); DOCS = os.path.join(RADICE, "docs")
filtro = [a for a in sys.argv[1:] if not a.startswith("--")]; veloce = "--veloce" in sys.argv
env = dict(os.environ, PW_CHROMIUM=os.environ.get("PW_CHROMIUM", "/usr/bin/google-chrome"))
esiti = []
def lancia(nome, cmd, porta=None):
    srv = None
    if porta: srv = subprocess.Popen([sys.executable, "-m", "http.server", str(porta)], cwd=DOCS, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.7)
    t = time.time()
    try:
        r = subprocess.run(cmd, cwd=RADICE, env=env, capture_output=True, text=True, timeout=60 if veloce else 240); ok = r.returncode == 0; coda = (r.stdout + r.stderr).strip().splitlines()[-2:]
    except subprocess.TimeoutExpired: ok, coda = False, ["tempo scaduto"]
    finally:
        if srv: srv.terminate()
    esiti.append((nome, ok, round(time.time() - t), coda)); print(("✓ " if ok else "✗ ") + nome, f"({round(time.time() - t)} s)", "" if ok else " | ".join(coda), flush=True)
for f in ["guardia_web.py", "controlli_base.py", "guardia_comandi.py"]:
    if os.path.exists(os.path.join(QUI, f)) and (not filtro or any(x in f for x in filtro)): lancia(f, [sys.executable, os.path.join(QUI, f)])
for f in sorted(glob.glob(os.path.join(QUI, "e2e", "*.py"))):
    n = os.path.basename(f)
    if filtro and not any(x in n for x in filtro): continue
    m = re.search(r"localhost:(\d{4})", open(f, encoding="utf-8").read())
    lancia("e2e/" + n, [sys.executable, f], m.group(1) if m else None)
for f in sorted(glob.glob(os.path.join(QUI, "worker", "*.mjs"))):
    n = os.path.basename(f)
    if filtro and not any(x in n for x in filtro): continue
    lancia("worker/" + n, ["node", f])
ko = [e for e in esiti if not e[1]]
print(f"\n{len(esiti) - len(ko)}/{len(esiti)} prove superate" + (": da guardare " + ", ".join(e[0] for e in ko) if ko else ""))
sys.exit(1 if ko else 0)
