# v248: profili di lavoro nella Home. Server: cd docs && python3 -m http.server 8891
import os
from playwright.sync_api import sync_playwright
KO=[]
def ok(c,t):
    print(("  ✓ " if c else "  ✗ ")+t)
    if not c: KO.append(t)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    _c=b.new_context(viewport={"width":412,"height":915},service_workers="block"); _c.add_init_script("localStorage.setItem('ed_on','1')"); pg=_c.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8891/"); pg.wait_for_timeout(1500); ev=pg.evaluate
    ev("vaiTab('home')"); pg.wait_for_timeout(500)
    ok(ev("document.querySelectorAll('[data-hm-prof]').length")==3,"tre profili visibili")
    ev("document.querySelector('[data-hm-prof=cantiere]').click()"); pg.wait_for_timeout(300)
    w=ev("[...document.querySelectorAll('[data-hm-w]')].map(x=>x.dataset.hmW)")
    ok(w[:3]==["barra","scadenze","urgenti"] and "notizie" not in w,f"cantiere: {w}")
    ok(ev("document.querySelector('[data-hm-prof=cantiere]').classList.contains('on')"),"profilo attivo evidenziato")
    ev("document.querySelector('[data-hm-prof=risparmio]').click()"); pg.wait_for_timeout(300)
    w=ev("[...document.querySelectorAll('[data-hm-w]')].map(x=>x.dataset.hmW)")
    ok(w==["barra","giornata","scadenze","urgenti"],f"risparmio: {w}")
    ev("document.querySelector('[data-hm-prof=lavoro]').click()"); pg.wait_for_timeout(300)
    w=ev("[...document.querySelectorAll('[data-hm-w]')].map(x=>x.dataset.hmW)")
    ok("notizie" in w and "ia" in w and ev("localStorage.getItem('home_w')")is None,"lavoro: ordine automatico, tutti i riquadri")
    ev("document.querySelector('[data-hm-prof=cantiere]').click()"); ev("document.querySelector('[data-hm-pers]').click()"); ev("document.querySelector('[data-hm-auto]').click()"); pg.wait_for_timeout(300)
    ok(ev("localStorage.getItem('home_prof')")is None,"«Ordine automatico» toglie il profilo")
    ok("home_prof" in open(os.path.join(os.path.dirname(__file__),"..","..","..","docs","assistenti.js"),encoding="utf-8").read(),"backup include il profilo")
    ok(not errs,f"nessun errore {errs}"); b.close()
print("TUTTO OK" if not KO else "FALLITI: "+"; ".join(KO))
