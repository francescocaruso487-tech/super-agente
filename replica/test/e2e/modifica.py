# v340: modalità modifica dei blocchi (ordine, misura, nascondi) in Notizie/Cerca/Studio
# uso: server su 8934: cd docs && python3 -m http.server 8934
from playwright.sync_api import sync_playwright
ko=0
def ok(c,t):
    global ko; print(("  ✓ " if c else "  ✗ ")+t); ko+= (not c)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.add_init_script("localStorage.setItem('bib_auto','0')")
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8934/index.html"); pg.wait_for_timeout(2000)
    pg.evaluate("Aspetto.apri()"); pg.wait_for_timeout(300)
    ok(pg.evaluate("document.querySelectorAll('#asp-ov [data-mod-entra]').length")==3,"in Aspetto ci sono i tre tasti per modificare Notizie, Cerca, Studio")
    pg.evaluate("document.querySelector('#asp-ov [data-mod-entra=archivio]').click()"); pg.wait_for_timeout(600)
    ok(pg.evaluate("document.body.dataset.tab")=="archivio" and pg.evaluate("!!document.getElementById('mod-barra')"),"si entra nella modalità modifica di Cerca")
    pg.evaluate("document.getElementById('chips-archivio').click()"); pg.wait_for_timeout(200)
    ok(pg.evaluate("Modifica._stato().sel")=="chips-archivio","toccando un blocco lo si sceglie")
    for _ in range(3):
        if pg.evaluate("(()=>{const o=Modifica.conf('archivio').ord;return o.length&&o.indexOf('chips-archivio')<o.indexOf('cerca')})()"): break
        pg.evaluate("document.querySelector('[data-mod=su]').click()"); pg.wait_for_timeout(200)
    K=pg.evaluate("Modifica.conf('archivio').ord")
    ok(K and K.index("chips-archivio")<K.index("cerca"),"il blocco sale sopra la barra di ricerca: "+str(K))
    ok(pg.evaluate("getComputedStyle(document.getElementById('chips-archivio')).order")=="0","l'ordine si vede nella pagina")
    pg.evaluate("document.querySelector('[data-mod=piu]').click()"); pg.wait_for_timeout(200)
    ok(pg.evaluate("document.getElementById('chips-archivio').style.zoom")=="1.15","il blocco diventa più grande")
    pg.evaluate("document.querySelector('[data-mod=off]').click()"); pg.wait_for_timeout(200)
    ok(pg.evaluate("document.getElementById('chips-archivio').classList.contains('mod-off-edit')"),"in modifica il blocco nascosto si vede sbiadito (si può rimettere)")
    pg.evaluate("document.querySelector('[data-mod=fine]').click()"); pg.wait_for_timeout(300)
    ok(pg.evaluate("document.getElementById('chips-archivio').classList.contains('mod-off')"),"finita la modifica il blocco è nascosto")
    pg.reload(); pg.wait_for_timeout(1800); pg.evaluate("window.vaiTab('archivio')"); pg.wait_for_timeout(500)
    ok(pg.evaluate("document.getElementById('chips-archivio').classList.contains('mod-off')"),"la scelta resta dopo aver riaperto l'app")
    pg.evaluate("Modifica.entra('archivio')"); pg.wait_for_timeout(500)
    pg.evaluate("document.querySelector('[data-mod=zero]').click()"); pg.wait_for_timeout(300)
    pg.evaluate("document.querySelector('[data-mod=fine]').click()"); pg.wait_for_timeout(300)
    ok(not pg.evaluate("document.getElementById('chips-archivio').classList.contains('mod-off')") and pg.evaluate("Modifica.conf('archivio').ord.length")==0,"«Ripristina questa schermata» rimette tutto")
    ok(not errs,"nessun errore "+str(errs[:2]))
    b.close()
raise SystemExit(1 if ko else 0)
