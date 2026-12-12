# v295: ricerca con parole affini, sentenze e Wiki nella ricerca, vista Pratiche del Wiki. Server: cd docs && python3 -m http.server 8918
import sys, json
from playwright.sync_api import sync_playwright
KO = []
def ok(c, cosa):
    print(("  ✓ " if c else "  ✗ ") + cosa)
    if not c: KO.append(cosa)
PR = [{"id": "p1", "titolo": "Villa Rossi sanatoria", "stato": "aperta", "fig": "geometra", "fatti": [{"t": "Presentata istanza di accertamento di conformità ai sensi del D.P.R. 380/2001", "d": 1}], "compiti": [], "note": ""}]
INIT = "if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');localStorage.setItem('ass_pratiche'," + json.dumps(json.dumps(PR)) + ");}"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block"); ctx.add_init_script(INIT)
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8918/"); pg.wait_for_timeout(2500)
    ok("condono" in pg.evaluate("Ricerca._affini('sanatoria')"), "«sanatoria» ha come affine «condono»")
    r = pg.evaluate("Ricerca.ovunque('condono Rossi')"); ok(any(x.get("pid") == "p1" for x in r["righe"]), "«condono» trova la pratica che parla di sanatoria/accertamento di conformità")
    r = pg.evaluate("Ricerca.ovunque('cosa dice il D.P.R. 380/2001')"); ok(any("D.P.R. 380/2001" in x.get("t", "") for x in r["righe"]), "una norma nella domanda compare dal Wiki")
    pg.evaluate("document.querySelector('[data-wiki]').click()"); pg.wait_for_timeout(1500)
    pg.evaluate("document.querySelector('[data-wk-v=pratiche]').click()"); pg.wait_for_timeout(300)
    t = pg.evaluate("document.querySelector('#wk-ov').textContent"); ok("Villa Rossi" in t and "380/2001" in t, "vista Pratiche: la pratica e la norma citata nei fatti")
    ok(not errs, "nessun errore JS: " + str(errs[:2]))
    b.close()
print("TUTTO OK" if not KO else f"FALLITI {len(KO)}"); sys.exit(1 if KO else 0)
