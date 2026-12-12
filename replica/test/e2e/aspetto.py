# v315: pannello «Aspetto»: testo e densità per area, angoli, barra in basso, ripristino
# uso: server su 8928: cd docs && python3 -m http.server 8928
from playwright.sync_api import sync_playwright
ko=0
def ok(c,t):
    global ko; print(("  ✓ " if c else "  ✗ ")+t); ko+= (not c)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.add_init_script("localStorage.setItem('bib_auto','0')")
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8928/index.html"); pg.wait_for_timeout(2000)
    pg.evaluate("Aspetto.apri()"); pg.wait_for_timeout(300)
    ok(pg.evaluate("document.querySelectorAll('#asp-ov [data-asp-ts]').length")==5,"il pannello ha il testo per le 5 aree")
    pg.evaluate("""(()=>{const i=document.querySelector('#asp-ov [data-asp-ts=home]');i.value='1.3';i.dispatchEvent(new Event('input',{bubbles:true}))})()""")
    ts_home=pg.evaluate("parseFloat(getComputedStyle(document.body).getPropertyValue('--ts'))")
    ok(abs(ts_home-1.3)<0.01,"in Home il testo è al 130%: "+str(ts_home))
    pg.evaluate("window.vaiTab('studio')"); pg.wait_for_timeout(500)
    ts_st=pg.evaluate("getComputedStyle(document.body).getPropertyValue('--ts')").strip()
    ok(ts_st in ("","1"),"nello Studio il testo resta normale ("+ts_st+")")
    pg.evaluate("window.vaiTab('home')")
    pg.evaluate("document.querySelector('#asp-ov [data-asp-d=home][data-v=\"0.75\"]').click()"); pg.wait_for_timeout(200)
    ok(pg.evaluate("getComputedStyle(document.body).getPropertyValue('--d').trim()")=="0.75","densità compatta in Home")
    pg.evaluate("""(()=>{const i=document.querySelector('#asp-ov [data-asp-r]');i.value='0.4';i.dispatchEvent(new Event('input',{bubbles:true}))})()""")
    ok(pg.evaluate("document.documentElement.style.getPropertyValue('--r')")=="10px","gli angoli diventano meno tondi")
    pg.evaluate("document.querySelector('#asp-ov [data-asp-lab]').click()")
    ok(pg.evaluate("document.body.classList.contains('asp-nolab')"),"la barra in basso perde le scritte")
    pg.evaluate("document.querySelector('#asp-ov [data-asp-reset]').click()"); pg.wait_for_timeout(200)
    ok(pg.evaluate("localStorage.getItem('aspetto')")is None and not pg.evaluate("document.body.classList.contains('asp-nolab')") and pg.evaluate("document.documentElement.style.getPropertyValue('--r')")=="","«Ripristina il predefinito» toglie tutto")
    pg.evaluate("document.querySelector('#asp-ov [data-asp-x]').click()")
    pg.evaluate("window.vaiTab('altro')"); pg.wait_for_timeout(500)
    ok(pg.evaluate("document.querySelectorAll('#tab-altro [data-aspetto]').length")>=1,"la voce «Aspetto» è in Altro")
    ok(not errs,"nessun errore di pagina "+str(errs[:2]))
    b.close()
raise SystemExit(1 if ko else 0)
