# v362: comandi per usare l'app dalla barra (senza IA). Server su 8957: cd docs && python3 -m http.server 8957
from playwright.sync_api import sync_playwright
ko=0
def ok(c,t):
    global ko; print(("  ✓ " if c else "  ✗ ")+t); ko+= (not c)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.add_init_script("localStorage.setItem('bib_auto','0')")
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8957/index.html"); pg.wait_for_timeout(2500)
    run=lambda f: pg.evaluate("(f)=>{HOME.esegui(f)}",f)
    run("profilo casa"); pg.wait_for_timeout(300); ok(pg.evaluate("localStorage.getItem('home_prof')")=='"casa"',"«profilo casa» cambia profilo")
    run("carattere futuristico"); pg.wait_for_timeout(300); ok("tech"==pg.evaluate("JSON.parse(localStorage.getItem('aspetto')).fnt"),"«carattere futuristico»")
    run("testo piu grande"); pg.wait_for_timeout(300); ok(pg.evaluate("JSON.parse(localStorage.getItem('aspetto')).ts.home")==1.15,"«testo più grande»")
    run("togli il riquadro notizie"); pg.wait_for_timeout(300); ok(not pg.evaluate("!!document.querySelector('#home-box [data-hm-w=notizie]')"),"«togli il riquadro notizie»")
    run("aggiungi il riquadro notizie"); pg.wait_for_timeout(300); ok(pg.evaluate("!!document.querySelector('#home-box [data-hm-w=notizie]')"),"«aggiungi il riquadro notizie»")
    run("aggancia biblioteca alla home"); pg.wait_for_timeout(300); ok(pg.evaluate("Funzioni.pin().some(i=>/biblioteca/.test(i))"),"«aggancia biblioteca alla home»")
    run("togli biblioteca dalla home"); pg.wait_for_timeout(300); ok(not pg.evaluate("Funzioni.pin().some(i=>/biblioteca/.test(i))"),"«togli biblioteca dalla home»")
    ok(pg.evaluate("AzioniApp.prova('che tempo fa domani')")==None,"una domanda normale non viene scambiata per comando")
    ok(not errs,"nessun errore: %s"%errs[:2]); b.close()
raise SystemExit(1 if ko else 0)
