# v322: tasti rapidi della Home a scelta, con ripristino
# uso: server su 8931: cd docs && python3 -m http.server 8931
from playwright.sync_api import sync_playwright
ko=0
def ok(c,t):
    global ko; print(("  ✓ " if c else "  ✗ ")+t); ko+= (not c)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.add_init_script("localStorage.setItem('bib_auto','0');localStorage.setItem('home_w',JSON.stringify({ord:['barra','scorciatoie'],off:[]}))")
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8931/index.html"); pg.wait_for_timeout(2000)
    n0=pg.evaluate("document.querySelectorAll('#home-box [data-hm-w=scorciatoie] [data-hm-sc]').length")
    ok(n0==7,"di partenza i tasti sono 7 (gli altri 3 sono già nel Centro di comando): "+str(n0))
    pg.evaluate("document.querySelector('[data-hm-scmodo]').click()"); pg.wait_for_timeout(200)
    pg.evaluate("document.querySelector('[data-hm-scsel=verifiche]').click()"); pg.wait_for_timeout(200)
    pg.evaluate("document.querySelector('[data-hm-scfine]').click()"); pg.wait_for_timeout(200)
    ok(pg.evaluate("document.querySelectorAll('#home-box [data-hm-w=scorciatoie] [data-hm-sc]').length")==n0-1,"spegnendo «Verifiche» ne resta uno in meno")
    ok(pg.evaluate("!document.querySelector('#home-box [data-hm-w=scorciatoie] [data-hm-sc=verifiche]')"),"«Verifiche» non c'è più")
    pg.evaluate("document.querySelector('[data-hm-scmodo]').click()"); pg.wait_for_timeout(200)
    pg.evaluate("document.querySelector('[data-hm-screset]').click()"); pg.wait_for_timeout(200)
    pg.evaluate("document.querySelector('[data-hm-scfine]').click()"); pg.wait_for_timeout(200)
    ok(pg.evaluate("document.querySelectorAll('#home-box [data-hm-w=scorciatoie] [data-hm-sc]').length")==7,"il ripristino li riporta a 7")
    ok(not errs,"nessun errore di pagina "+str(errs[:2]))
    b.close()
raise SystemExit(1 if ko else 0)
