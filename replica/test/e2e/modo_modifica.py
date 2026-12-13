# Interruttore Modifica: OFF = statica, ON = Aggiungi/Modifica e profili extra
# Server: cd docs && python3 -m http.server 8990
import sys
from playwright.sync_api import sync_playwright
ok = True
def chk(c, m):
    global ok
    print(("✓ " if c else "✗ ") + m); ok = ok and c
if True:
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"]); ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.add_init_script("localStorage.setItem('bib_auto','0')")
        pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
        pg.goto("http://localhost:8990/index.html"); pg.wait_for_timeout(2500)
        vis=lambda s: pg.evaluate("s=>{const e=document.querySelector(s);return !!e&&e.getClientRects().length>0}", s)
        chk(vis("#btn-ed"), "interruttore presente in alto")
        chk(not vis("[data-wd-aggiungi]"), "OFF: niente Aggiungi")
        chk(not vis("[data-hm-prof=cantiere]"), "OFF: profili extra nascosti")
        chk(vis("[data-hm-prof=lavoro]") and vis("[data-hm-prof=casa]"), "OFF: restano Ufficio e Casa")
        pg.click("#btn-ed"); pg.wait_for_timeout(600)
        chk(vis("[data-wd-aggiungi]") and vis("[data-wd-modifica]"), "ON: Aggiungi e Modifica")
        chk(vis("[data-hm-prof=cantiere]"), "ON: profili di fabbrica rimostrati")
        pg.click("#btn-ed"); pg.wait_for_timeout(600)
        chk(not vis("[data-wd-aggiungi]"), "di nuovo OFF: statica")
        chk(not errs, "nessun errore: %s" % errs[:1])
        b.close()
sys.exit(0 if ok else 1)
