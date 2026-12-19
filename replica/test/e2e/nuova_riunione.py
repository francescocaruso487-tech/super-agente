# v435: «Nuova chat in riunione»: crea la pratica e parte subito la riunione. Server: cd docs && python3 -m http.server 8883
import sys
from playwright.sync_api import sync_playwright
KO = []
def ok(c, cosa):
    print(("  ✓ " if c else "  ✗ ") + cosa)
    if not c: KO.append(cosa)
INIT = ("if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_voce','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');localStorage.setItem('ass_pratiche','[]');}")
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block"); ctx.add_init_script(INIT)
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8883/"); pg.wait_for_timeout(1800)
    pg.evaluate("window.vaiTab('studio')"); pg.wait_for_timeout(600); pg.evaluate("document.querySelector('[data-ass-prat]').click()"); pg.wait_for_timeout(500)
    ok(pg.locator("[data-ass-nuovariu]").count() == 1, "c'è il tasto «Nuova chat in riunione»")
    pg.evaluate("document.querySelector('[data-ass-nuovariu]').click()"); pg.wait_for_timeout(300)
    ok(pg.locator("#ass-riu-testo").count() == 1, "si apre il campo per il problema")
    pg.evaluate("document.querySelector('[data-ass-riuparti]').click()"); pg.wait_for_timeout(300)
    ok(pg.locator("#ass-riu-testo").count() == 1, "senza testo non parte (resta il campo)")
    pg.fill("#ass-riu-testo", "Spostare un muro portante al 2° piano")
    pg.evaluate("document.querySelector('[data-ass-riuparti]').click()"); pg.wait_for_timeout(900)
    pr = pg.evaluate("JSON.parse(localStorage.getItem('ass_pratiche')||'[]')")
    ok(len(pr) == 1 and pr[0]["titolo"].startswith("Riunione: Spostare"), f"nata una pratica: {[x['titolo'] for x in pr]}")
    t = pg.inner_text("body")
    ok("Riunione: Spostare un muro" in t, "la riunione è partita nella nuova chat")
    ok(not errs, f"nessun errore: {errs[:2]}")
    b.close()
print("KO:", KO); sys.exit(1 if KO else 0)
