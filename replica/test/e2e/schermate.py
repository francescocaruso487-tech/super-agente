# v351: Le mie schermate. Server su 8944: cd docs && python3 -m http.server 8944
from playwright.sync_api import sync_playwright
ko=0
def ok(c,t):
    global ko; print(("  ✓ " if c else "  ✗ ")+t); ko+= (not c)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.add_init_script("localStorage.setItem('bib_auto','0')")
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8944/index.html"); pg.wait_for_timeout(2000)
    n=pg.evaluate("Schermate.catalogo().length"); ok(n>40,"catalogo con riquadri, contatori, schede e funzioni di Altro: %d"%n)
    ok(pg.evaluate("Schermate.valida([{id:'riq:inventato'},{t:'kpi',k:'scadute'},{t:'testo',txt:'<b>x</b>'},{t:'az',sel:'#x'}]).length")==2,"i componenti inventati vengono scartati")
    bl=pg.evaluate("Schermate.daParole('una schermata con scadenze, notizie e mappa')"); ok(len(bl)>=2,"senza IA: parole chiave -> componenti (%d)"%len(bl))
    pg.evaluate("Schermate.apri(null)"); pg.wait_for_timeout(300)
    ok(pg.is_visible("#sm-ov"),"pannello aperto, Home sotto come anteprima")
    pg.evaluate("document.querySelector('[data-sm-add=\"kpi:scadute\"]').click()"); pg.evaluate("document.querySelector('[data-sm-add=\"riq:scadenze\"]').click()")
    pg.evaluate("document.querySelectorAll('#sm-ov details').forEach(d=>d.open=true)"); pg.fill("#sm-tx","Nota di prova"); pg.evaluate("document.querySelector('[data-sm-addt=testo]').click()"); pg.wait_for_timeout(200)
    ok(pg.evaluate("!!document.querySelector('#home-box .sm-nome')") and "Nota di prova" in pg.inner_text("#home-box"),"anteprima dal vivo sulla Home")
    pg.evaluate("document.querySelector('[data-sm-giu=\"0\"]').click()"); ok(pg.evaluate("Schermate.attiva().blocchi[1].t")=="kpi","sposta giù")
    pg.evaluate("document.querySelectorAll('#sm-ov details').forEach(d=>d.open=true)"); pg.fill("#sm-nome","Cantiere"); pg.evaluate("document.querySelector('[data-sm-ok]').click()"); pg.wait_for_timeout(300)
    ok(not pg.is_visible("#sm-ov") and pg.evaluate("Schermate.lista().length")==1 and pg.evaluate("Schermate.attiva().nome")=="Cantiere","salva e usa")
    pg.reload(); pg.wait_for_timeout(1800); ok("Cantiere" in pg.inner_text("#home-box"),"dopo il riavvio la schermata resta")
    code=pg.evaluate("Schermate.esporta(Schermate.lista()[0])"); ok(code.startswith("SSC1:") and pg.evaluate("(c)=>Schermate.importa(c).blocchi.length",code)==3,"esporta e importa")
    pg.evaluate("document.querySelector('[data-sm-std]').click()"); pg.wait_for_timeout(300)
    ok(pg.evaluate("!document.querySelector('#home-box .sm-nome')"),"«Torna alla Home standard»")
    ok(not errs,"nessun errore: "+str(errs[:2]))
    b.close()
print("KO" if ko else "OK"); raise SystemExit(ko)
