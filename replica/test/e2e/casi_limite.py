# v401: casi limite dei pannelli nuovi: testi lunghi ed emoji, doppio tocco, solo tastiera, nomi per il lettore schermo. Server: cd docs && python3 -m http.server 8990
from playwright.sync_api import sync_playwright
KO = []
def ok(c, cosa):
    print(("  ✓ " if c else "  ✗ ") + cosa)
    if not c: KO.append(cosa)
LUNGO = ("Controllare il solaio del piano terra – è già «sanato»? 🏗️ " * 60)[:1000]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 360, "height": 740}, service_workers="block"); ctx.add_init_script("localStorage.setItem('bib_auto','0')")
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:8990/index.html"); pg.wait_for_timeout(2000)
    pg.evaluate("window.praticheTutte=()=>[{id:'p1',titolo:'Rossi – Bagno',stato:'aperta',compiti:[]}]")
    pg.evaluate("AppuntiVeloci.apri()"); pg.wait_for_selector("[data-av-t]")
    pg.fill("[data-av-t]", LUNGO); pg.click("[data-av-add]")
    ok(pg.evaluate("AppuntiVeloci.lista()[0].t.length") <= 1000 and "🏗️" in pg.evaluate("AppuntiVeloci.lista()[0].t"), "testo lungo con emoji e accenti salvato senza rompersi")
    ok(pg.evaluate("document.querySelector('#av-ov .sk-box').scrollWidth <= document.querySelector('#av-ov .sk-box').clientWidth + 1"), "il testo lungo non esce dallo schermo stretto")
    pg.fill("[data-av-t]", "doppio tocco"); pg.evaluate("document.querySelector('[data-av-add]').click(); document.querySelector('[data-av-add]') && document.querySelector('[data-av-add]').click()")
    ok(pg.evaluate("AppuntiVeloci.lista().filter(a=>a.t==='doppio tocco').length") == 1, "un doppio tocco su «Salva» non crea due appunti")
    pg.focus("[data-av-t]"); pg.keyboard.press("Tab"); ok(pg.evaluate("!!document.activeElement && document.activeElement.tagName==='BUTTON'"), "con la tastiera si passa dal campo ai tasti")
    ok(pg.evaluate("[...document.querySelectorAll('#av-ov textarea,#av-ov select,#av-ov input')].every(x=>x.getAttribute('aria-label')||x.id)"), "ogni campo ha un nome per il lettore schermo")
    pg.evaluate("AppuntiVeloci.chiudi(); PraticaNote.apri()"); pg.wait_for_selector("#pn-ov [data-pn-add]")
    ok(pg.evaluate("[...document.querySelectorAll('#pn-ov textarea,#pn-ov select,#pn-ov input')].every(x=>x.getAttribute('aria-label'))"), "anche nelle note ogni campo ha un nome")
    pg.evaluate("PraticaNote.chiudi()")
    # due schede: un appunto scritto altrove si vede riaprendo
    pg2 = ctx.new_page(); pg2.goto("http://localhost:8990/index.html"); pg2.wait_for_timeout(1500)
    ok(pg2.evaluate("AppuntiVeloci.lista().length") >= 1, "una seconda scheda legge gli stessi appunti")
    ok(not errs, "nessun errore " + str(errs[:2])); b.close()
raise SystemExit(1 if KO else 0)
