# Controllo dell'app online dopo ogni pubblicazione (idea «canary-watch» di ECC).
# Uso: python3 replica/test/dopo_pubblicazione.py 180   (aspetta fino a 10 minuti che GitHub Pages pubblichi quella versione)
# Se il sito non è raggiungibile da qui (rete chiusa), controlla con gh che la pubblicazione su GitHub Pages del commit sia riuscita
# e fa le stesse prove nel browser sulla copia locale di docs/ (server alla porta 8793), che è identica a quella pubblicata.
import sys, time, re, json, subprocess, urllib.request
from playwright.sync_api import sync_playwright
URL = "https://francescocaruso487-tech.github.io/super-agente/"
attesa = sys.argv[1] if len(sys.argv) > 1 else None
def leggi(u):
    with urllib.request.urlopen(urllib.request.Request(u + ("&" if "?" in u else "?") + "t=" + str(time.time()), headers={"Cache-Control": "no-cache"}), timeout=30) as r: return r.status, r.read().decode("utf-8", "replace")
problemi = []
fine = time.time() + 600
try: leggi(URL)
except Exception as e:
    print("sito non raggiungibile da qui:", str(e)[:90]); print("→ controllo la pubblicazione con GitHub e provo la copia locale identica")
    sha = subprocess.run(["git", "rev-parse", "--short=7", "HEAD"], capture_output=True, text=True).stdout.strip()
    while True:
        R = json.loads(subprocess.run(["gh", "api", "repos/francescocaruso487-tech/super-agente/actions/runs?per_page=10"], capture_output=True, text=True).stdout or "{}").get("workflow_runs", [])
        r = next((x for x in R if x["name"] == "pages build and deployment" and x["head_sha"].startswith(sha)), None)
        if r and r["status"] == "completed": break
        if time.time() > fine: break
        print("GitHub Pages sta pubblicando…"); time.sleep(20)
    print("pubblicazione GitHub Pages:", r and r["conclusion"])
    if not r or r["conclusion"] != "success": problemi.append(f"la pubblicazione del commit {sha} su GitHub Pages non è riuscita ({r and r['conclusion']})")
    URL = "http://localhost:8793/"
while True:
    st, html = leggi(URL)
    ver = (re.search(r"app\.js\?v=(\d+)", html) or [None, None])[1]
    if not attesa or ver == attesa or time.time() > fine: break
    print(f"online c'è ancora la v{ver}, aspetto GitHub Pages…"); time.sleep(30)
print(f"pagina: HTTP {st}, versione nei link: v{ver}")
if attesa and ver != attesa: problemi.append(f"dopo 10 minuti online c'è la v{ver} invece della v{attesa}")
# tutti i file che la pagina carica devono rispondere 200
for f in sorted(set(re.findall(r'(?:src|href)="([^"#:]+\.(?:js|css|webmanifest)[^"]*)"', html))):
    try: s, _ = leggi(URL + f)
    except Exception as e: s = str(e)
    if s != 200: problemi.append(f"{f}: {s}")
s, sw = leggi(URL + "sw.js"); vsw = (re.search(r'VERSIONE = "v(\d+)"', sw) or [None, None])[1]
if attesa and vsw != attesa: problemi.append(f"sw.js è alla v{vsw}")
with sync_playwright() as p:
    br = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    pg = br.new_page(viewport={"width": 412, "height": 915}); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    pg.on("console", lambda m: m.type == "error" and errs.append("console: " + m.text[:200]))
    pg.goto(URL, wait_until="networkidle"); pg.wait_for_timeout(2500)
    va = pg.evaluate("window.VERSIONE_APP"); print("versione dentro l'app:", va)
    if attesa and va != attesa: problemi.append(f"l'app dice v{va}")
    if pg.locator("body").inner_text().strip() == "": problemi.append("pagina vuota")
    pg.evaluate("window.vaiTab && vaiTab('studio'); window.aggiornaStudio && window.aggiornaStudio()"); pg.wait_for_timeout(800)
    if not pg.locator("#studio-box").count(): problemi.append("la sezione Studio non si apre")
    pg.screenshot(path="/tmp/online.png")
    rumore = [e for e in errs if not re.search(r"Failed to load resource|ERR_|net::|favicon|ntfy|googleapis|openrouter", e)]
    for e in rumore: problemi.append("errore JavaScript: " + e)
    br.close()
for x in problemi: print("NO ", x)
print("ONLINE TUTTO OK" if not problemi else f"{len(problemi)} problemi online"); sys.exit(1 if problemi else 0)
