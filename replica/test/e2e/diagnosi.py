# v300: diagnosi delle funzioni (cosa va, cosa no, quale ripiego). Server: cd docs && python3 -m http.server 8923
import sys
from playwright.sync_api import sync_playwright
KO = []
def ok(c, cosa):
    print(("  ✓ " if c else "  ✗ ") + cosa)
    if not c: KO.append(cosa)
INIT = "if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');}"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block"); ctx.add_init_script(INIT)
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8923/"); pg.wait_for_timeout(1500)
    pg.evaluate("document.querySelector('[data-diagnosi]').click()"); pg.wait_for_selector("#dg-ov .ass-comp", timeout=15000); pg.wait_for_timeout(300)
    t = pg.inner_text("#dg-ov")
    for voce in ["IA locale veloce", "Motore sul processore", "Voce italiana del telefono", "Microfono della Home", "Fotocamera", "Archivio dei documenti", "Notifiche dell'app", "Funzionamento senza rete"]:
        ok(voce in t, f"voce presente: {voce}")
    ok("funzioni vanno" in t and "Browser" in t or "PWA" in t, "riepilogo e ambiente in alto")
    R = pg.evaluate("Diagnosi.prove().then(r=>r.filter(x=>!x.ok).map(x=>[x.n,x.rip]))")
    ok(all(r[1] for r in R), f"ogni funzione che manca ha il suo ripiego ({len(R)} mancanti: {[r[0][:25] for r in R]})")
    pg.evaluate("document.querySelector('[data-dg-copia]').click()"); pg.wait_for_timeout(300)
    ok(pg.evaluate("Diagnosi.rapporto()").count("\n") >= 15, "il rapporto è completo e copiabile")
    ok(not errs, "nessun errore JS: " + str(errs[:2]))
    b.close()
print("TUTTO OK" if not KO else f"FALLITI {len(KO)}"); sys.exit(1 if KO else 0)
