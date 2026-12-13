# v348: workspace tuoi nella Home (salva, richiama, elimina). Server su 8941: cd docs && python3 -m http.server 8941
from playwright.sync_api import sync_playwright
ko=0
def ok(c,t):
    global ko; print(("  ✓ " if c else "  ✗ ")+t); ko+= (not c)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.add_init_script("localStorage.setItem('bib_auto','0');localStorage.setItem('ed_on','1')")
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8941/index.html"); pg.wait_for_timeout(2000)
    pg.click("[data-hm-prof=focus]"); pg.wait_for_timeout(300)
    n1=pg.evaluate("document.querySelectorAll('#home-box .hm-w').length")
    pg.click("[data-hm-wsmenu]"); pg.wait_for_timeout(300); pg.click(".pp-voce[data-pp=salva]"); pg.wait_for_timeout(300); pg.fill(".pp-campo","Mattina"); pg.press(".pp-campo","Enter"); pg.wait_for_timeout(400)
    ok(pg.evaluate("JSON.parse(localStorage.home_ws).length")==1,"il layout si salva con un nome (dal menu)")
    pg.click("[data-hm-prof=lavoro]"); pg.wait_for_timeout(300)
    n2=pg.evaluate("document.querySelectorAll('#home-box .hm-w').length")
    pg.click("[data-hm-wsmenu]"); pg.wait_for_timeout(300); pg.click(".pp-voce[data-pp=u0]"); pg.wait_for_timeout(400)
    ok(pg.evaluate("document.querySelectorAll('#home-box .hm-w').length")==n1 and n1!=n2,"richiamandolo torna lo stesso layout (%d→%d→%d)"%(n1,n2,n1))
    pg.click("[data-hm-wsmenu]"); pg.wait_for_timeout(300); pg.click(".pp-voce[data-pp=del]"); pg.wait_for_timeout(300); pg.click(".pp-ok"); pg.wait_for_timeout(400)
    ok(pg.evaluate("JSON.parse(localStorage.home_ws).length")==0,"si elimina")
    ok(not errs,"nessun errore "+str(errs[:2]))
    b.close()
raise SystemExit(1 if ko else 0)
