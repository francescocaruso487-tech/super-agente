# v358: tasto «Funzioni» in ogni schermata, carattere futuristico, widget «Cosa fanno le IA». Server su 8952: cd docs && python3 -m http.server 8952
from playwright.sync_api import sync_playwright
ko=0
def ok(c,t):
    global ko; print(("  ✓ " if c else "  ✗ ")+t); ko+= (not c)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.add_init_script("localStorage.setItem('bib_auto','0')")
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8952/index.html"); pg.wait_for_timeout(2500)
    for t in ["home","novita","studio","archivio","altro"]:
        pg.evaluate("(t)=>window.vaiTab(t)",t); pg.wait_for_timeout(300)
        ok(pg.is_visible("#btn-fn"),"tasto Funzioni visibile in %s"%t)
    pg.evaluate("window.vaiTab('studio')"); pg.click("#btn-fn"); pg.wait_for_timeout(500)
    ok(pg.is_visible(".pp-lista .pp-voce"),"si apre l'elenco con ricerca")
    g=pg.evaluate("[...document.querySelectorAll('.pp-gr')].map(x=>x.textContent)"); ok(any("Per questa schermata" in x for x in g),"c'è il gruppo per la schermata: %s"%g[:3])
    pg.fill(".pp-cerca","bibliot"); pg.wait_for_timeout(200); pg.click(".pp-voce >> nth=0"); pg.wait_for_timeout(600)
    ok(pg.is_visible("#bib-ov"),"scegliendo una funzione si apre da qualunque schermata")
    pg.evaluate("void (()=>{const x=document.querySelector('#bib-ov [data-bib-x]');if(x)x.click()})()")
    pg.evaluate("window.vaiTab('home')"); pg.wait_for_timeout(300)
    pg.evaluate("void (()=>{const a=JSON.parse(localStorage.getItem('aspetto')||'{}');a.fnt='tech';a.fw=600;a.num=true;localStorage.setItem('aspetto',JSON.stringify(a));Aspetto.applica()})()"); pg.wait_for_timeout(300)
    f=pg.evaluate("getComputedStyle(document.body).fontFamily"); ok("Bahnschrift" in f,"carattere Futuristico applicato: %s"%f[:40])
    pg.evaluate("void (()=>{localStorage.setItem('home_w',JSON.stringify({ord:HOME.TUTTI,off:[]}));HOME.disegna()})()"); pg.wait_for_timeout(300)
    ok(pg.is_visible("#home-box [data-hm-w=attivita]"),"il widget «Cosa fanno le IA» c'è")
    ok(not errs,"nessun errore: %s"%errs[:2]); b.close()
raise SystemExit(1 if ko else 0)
