# v363: pila intelligente: più riquadri in uno, niente doppioni con i riquadri singoli. Server su 8958: cd docs && python3 -m http.server 8958
from playwright.sync_api import sync_playwright
ko=0
def ok(c,t):
    global ko; print(("  ✓ " if c else "  ✗ ")+t); ko+= (not c)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.add_init_script("localStorage.setItem('bib_auto','0');localStorage.setItem('ed_on','1')")
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8958/index.html"); pg.wait_for_timeout(2500)
    pg.click("[data-wd-aggiungi]"); pg.wait_for_timeout(400)
    ok(pg.is_visible("#wd-ov [data-wd-agg=pila]"),"la Pila intelligente è tra i riquadri da aggiungere")
    pg.click("#wd-ov [data-wd-agg=pila]"); pg.wait_for_timeout(500); pg.click("#wd-ov [data-wd-ok]"); pg.wait_for_timeout(400)
    ok(pg.is_visible("#home-box .hm-pila"),"la pila compare nella Home")
    n=pg.evaluate("document.querySelectorAll('#home-box .hm-slide').length"); ok(n>=3,"la pila ha %d pagine"%n)
    ok(pg.evaluate("document.querySelectorAll('#home-box > .hm-w[data-hm-w=giornata]').length")==0,"«La giornata» non compare anche da sola (niente doppioni)")
    pg.evaluate("document.querySelector('.hm-pila').scrollTo(400,0)"); pg.wait_for_timeout(500)
    ok(pg.evaluate("document.querySelectorAll('[data-hm-dots] i.on').length")==1,"i puntini seguono la pagina")
    pg.evaluate("localStorage.setItem('home_pila',JSON.stringify(['notizie']))"); pg.evaluate("HOME.disegna()"); pg.wait_for_timeout(300)
    ok(pg.evaluate("document.querySelectorAll('#home-box > .hm-w[data-hm-w=giornata]').length")==1,"tolta dalla pila, «La giornata» torna da sola")
    ok(not errs,"nessun errore: %s"%errs[:2]); b.close()
raise SystemExit(1 if ko else 0)
