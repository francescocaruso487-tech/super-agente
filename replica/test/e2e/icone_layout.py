# v355: icone tue e layout per schermata. Server su 8948: cd docs && python3 -m http.server 8948
from playwright.sync_api import sync_playwright
ko=0
def ok(c,t):
    global ko; print(("  ✓ " if c else "  ✗ ")+t); ko+= (not c)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.add_init_script("localStorage.setItem('bib_auto','0')")
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8948/index.html"); pg.wait_for_timeout(2000)
    # --- layout
    pg.evaluate("vaiTab('altro')"); pg.wait_for_timeout(300)
    pg.evaluate("Layout.apri()"); pg.wait_for_timeout(300); ok(pg.is_visible("#ly-ov") and pg.evaluate("document.querySelectorAll('#ly-ov [data-ly]').length")==7,"pannello layout con 7 modi")
    pg.click("[data-ly=griglia]"); pg.wait_for_timeout(300)
    ok(pg.evaluate("getComputedStyle(document.querySelector('#tab-altro .al-griglia')).gridTemplateColumns.split(' ').length")==3,"la griglia a 3 colonne si vede SUBITO (anteprima dal vivo)")
    pg.click("[data-ly-ann]"); pg.wait_for_timeout(300); ok(pg.evaluate("document.body.dataset.lay")=="","Annulla riporta com'era")
    pg.evaluate("Layout.apri()"); pg.click("[data-ly=compatto]"); pg.click("[data-ly-ok]"); pg.wait_for_timeout(300)
    ok(pg.evaluate("Layout.cfg().altro")=="compatto" and pg.evaluate("document.body.dataset.lay")=="compatto","Applica salva per questa schermata")
    pg.evaluate("vaiTab('home')"); pg.wait_for_timeout(300); ok(pg.evaluate("document.body.dataset.lay")=="","un'altra schermata ha il suo layout")
    pg.evaluate("Layout.ripristina()")
    # --- icone
    pg.evaluate("IconeMie.apri()"); pg.wait_for_timeout(300); ok(pg.is_visible("#ic-ov"),"pannello stile icone")
    pg.click("[data-ic-forma=cerchio]"); pg.wait_for_timeout(200); ok(pg.evaluate("document.documentElement.classList.contains('ic-f-cerchio')"),"la forma cambia dal vivo")
    pg.click("[data-ic-stile=duotone]"); pg.wait_for_timeout(200); ok("fill-opacity" in pg.evaluate("document.getElementById('ico-st').textContent"),"stile duotone dal vivo")
    pg.click("[data-ic-ann]"); pg.wait_for_timeout(300); ok(not pg.evaluate("document.documentElement.classList.contains('ic-f-cerchio')"),"Annulla ripristina")
    pg.evaluate("vaiTab('altro')"); pg.wait_for_timeout(300)
    pg.evaluate("document.querySelector('.al-tile').click()"); pg.wait_for_timeout(300)
    k=pg.evaluate("(()=>{const r=document.querySelector('#altro-area .ui-riga');return IconeMie.chiave(r)})()")
    pg.evaluate("(k)=>IconeMie.imposta(k,{e:'🏗️'})",k); pg.wait_for_timeout(300)
    ok(pg.evaluate("!!document.querySelector('#altro-area .ui-riga .ic-mio')"),"una singola icona può diventare una emoji tua")
    pg.evaluate("(k)=>IconeMie.imposta(k,{i:'map'})",k); pg.wait_for_timeout(300); ok(pg.evaluate("!!document.querySelector('#altro-area .ui-riga svg.ic')"),"o un'altra icona dell'elenco")
    pg.evaluate("(k)=>IconeMie.imposta(k,null)",k); pg.wait_for_timeout(300); ok(pg.evaluate("(k)=>!IconeMie.cfg().sing[k]",k),"Ripristina la singola icona")
    # --- pannello Personalizza: cursori allineati
    pg.evaluate("vaiTab('home')"); pg.evaluate("Pressione.apriQui()"); pg.wait_for_timeout(400)
    xs=pg.evaluate("Array.from(document.querySelectorAll('#qui-ov input.pn-sl')).map(i=>Math.round(i.getBoundingClientRect().left))")
    ok(len(xs)==4 and len(set(xs))==1,"le 4 barre partono dallo stesso punto: %s"%xs)
    ok(pg.evaluate("document.querySelectorAll('#qui-ov .pn-c').length")>=8,"campioni di colore rotondi")
    ok(not errs,"nessun errore "+str(errs[:2])); b.close()
raise SystemExit(1 if ko else 0)
