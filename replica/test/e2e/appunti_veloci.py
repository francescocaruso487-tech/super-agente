# v401: appunti veloci (si salvano da soli, fissati in cima, spostati in pratica, tolti in «Tolti»). Server: cd docs && python3 -m http.server 8989
from playwright.sync_api import sync_playwright
KO = []
def ok(c, cosa):
    print(("  ✓ " if c else "  ✗ ") + cosa)
    if not c: KO.append(cosa)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block"); ctx.add_init_script("localStorage.setItem('bib_auto','0')")
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8989/index.html"); pg.wait_for_timeout(2000)
    pg.evaluate("window.praticheTutte=()=>[{id:'p1',titolo:'Rossi – Bagno',stato:'aperta',compiti:[]}]")
    pg.evaluate("AppuntiVeloci.apri()"); pg.wait_for_selector("#av-ov [data-av-t]")
    pg.fill("[data-av-t]", "Chiamare il geologo giovedì"); pg.wait_for_timeout(700)
    ok("geologo" in pg.evaluate("localStorage.getItem('appv_bozza')"), "mentre scrivi si salva da solo")
    pg.evaluate("AppuntiVeloci.chiudi()"); pg.evaluate("AppuntiVeloci.apri()"); pg.wait_for_selector("[data-av-t]")
    ok("geologo" in pg.input_value("[data-av-t]"), "riaprendo il testo scritto è ancora lì")
    pg.click("[data-av-add]"); pg.fill("[data-av-t]", "Comprare la marca da bollo"); pg.click("[data-av-add]")
    ok(pg.evaluate("AppuntiVeloci.lista().length") == 2, "due appunti salvati")
    pg.locator("[data-av-fis]").nth(1).click(); pg.wait_for_timeout(200)
    ok("geologo" in pg.locator("#av-ov .bib-r p").first.inner_text() or "geologo" in pg.inner_text("#av-ov .bib-r:nth-of-type(2)"), "quello fissato va in cima")
    ok(pg.evaluate("AppuntiVeloci.lista().filter(a=>a.fis).length") == 1, "uno solo è fissato")
    pg.locator("[data-av-sp]").first.click(); pg.select_option("[data-av-pid]", "p1"); pg.wait_for_timeout(200)
    ok(pg.evaluate("PraticaNote.aperte().length") == 1, "spostato come nota della pratica")
    pg.click("[data-av-via]"); pg.wait_for_timeout(300); pg.locator(".pp-ov button[data-pp=ok]").click(); pg.wait_for_timeout(300)
    ok(pg.evaluate("Nascosti.lista().some(x=>x.gruppo==='Appunti veloci tolti')"), "togliendo chiede conferma e finisce in «Tolti»")
    ok(pg.evaluate("Funzioni.regole()") == [], "regole dell'ecosistema rispettate")
    ok(not errs, "nessun errore " + str(errs[:2])); b.close()
raise SystemExit(1 if KO else 0)
