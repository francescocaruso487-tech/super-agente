# v397: note interne con etichette e verbale di riunione. Server: cd docs && python3 -m http.server 8986
from playwright.sync_api import sync_playwright
KO = []
def ok(c, cosa):
    print(("  ✓ " if c else "  ✗ ") + cosa)
    if not c: KO.append(cosa)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 412, "height": 915}, service_workers="block"); ctx.add_init_script("localStorage.setItem('bib_auto','0')")
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8986/index.html"); pg.wait_for_timeout(2000)
    pg.evaluate("""()=>{window.praticheTutte=()=>[{id:'p1',titolo:'Rossi – Bagno',stato:'aperta',compiti:[]}];window.__f=[];window.__c=[];
      window.aggiungiFattoPratica=(id,t)=>{window.__f.push([id,t]);return true};window.aggiungiCompitoPratica=(id,t)=>{window.__c.push([id,t]);return {}}}""")
    pg.evaluate("PraticaNote.apri()"); pg.wait_for_selector("#pn-ov [data-pn-add]")
    pg.select_option("[data-pn-pid]", "p1"); pg.fill("[data-pn-t]", "Richiamare il cliente per la delega"); pg.click("[data-pn-etn='da richiamare']"); pg.click("[data-pn-add]"); pg.wait_for_timeout(200)
    ok(pg.evaluate("PraticaNote.aperte('da richiamare').length") == 1, "nota con etichetta «da richiamare» salvata")
    ok(pg.evaluate("localStorage.getItem('ass_note_int')").count("delega") == 1, "la nota sta solo nella memoria del telefono")
    pg.click("[data-pn-ok]"); ok(pg.evaluate("PraticaNote.aperte().length") == 0, "«Fatto» toglie la nota dalle aperte")
    pg.click("[data-pn-via]"); pg.wait_for_timeout(300); pg.locator(".pp-ov button[data-pp=ok]").click(); pg.wait_for_timeout(300)
    ok(pg.evaluate("PraticaNote.tolte().length") == 1, "togliendo la nota chiede conferma e la conserva tra i Tolti")
    ok(pg.evaluate("Nascosti.lista().some(x=>x.gruppo==='Note interne tolte')"), "compare in «Tolti»")
    pg.evaluate("Nascosti.rimetti(Nascosti.lista().find(x=>x.gruppo==='Note interne tolte').id)")
    ok(pg.evaluate("PraticaNote.tolte().length") == 0 and pg.evaluate("JSON.parse(localStorage.getItem('ass_note_int')).length") == 1, "«Rimetti» la riporta")
    pg.click("[data-pn-tab=verbale]"); pg.select_option("[data-pn-vpid]", "p1"); pg.fill("[data-pn-v=dec]", "Si fa la CILA entro gennaio"); pg.fill("[data-pn-v=az]", "Rossi porta la firma entro venerdì\nIo preparo la tavola")
    pg.click("[data-pn-vsalva]"); pg.wait_for_timeout(200)
    ok(pg.evaluate("window.__f.length") == 1 and "CILA" in pg.evaluate("window.__f[0][1]"), "le decisioni entrano tra i fatti della pratica")
    ok(pg.evaluate("window.__c.length") == 2, "ogni azione diventa un compito")
    ok(pg.evaluate("JSON.parse(localStorage.getItem('ass_verbali')).length") == 1, "il verbale è conservato")
    ok(pg.evaluate("Funzioni.regole()") == [], "regole dell'ecosistema rispettate (nome, icona, area, parole)")
    ok(pg.evaluate("Funzioni.cerca('verbale riunione').some(f=>f.nome.includes('Note e verbali'))"), "si trova con le parole di tutti i giorni")
    ok(not errs, "nessun errore " + str(errs[:2])); b.close()
raise SystemExit(1 if KO else 0)
