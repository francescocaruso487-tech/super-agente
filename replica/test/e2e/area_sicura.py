# v351: area sicura, campi di testo senza angolino, banner APK. Server su 8945: cd docs && python3 -m http.server 8945
from playwright.sync_api import sync_playwright
ko=0
def ok(c,t):
    global ko; print(("  ✓ " if c else "  ✗ ")+t); ko+= (not c)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.add_init_script("localStorage.setItem('bib_auto','0')")
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8945/index.html"); pg.wait_for_timeout(1800)
    ok(pg.evaluate("getComputedStyle(document.querySelector('.top')).paddingTop")!="","barra in alto usa il margine di sistema")
    ok(pg.evaluate("document.documentElement.style.getPropertyValue('--sat')")=="" ,"nel browser nessun margine di riserva (solo nell'APK)")
    pg.evaluate("document.body.insertAdjacentHTML('beforeend','<textarea id=tt></textarea>')")
    ok(pg.evaluate("getComputedStyle(document.getElementById('tt')).resize")=="none","niente angolino di ridimensionamento")
    pg.evaluate("localStorage.setItem('apk_nuovo',JSON.stringify({n:5,url:'x',mio:3}))")
    pg.evaluate("window.NativoApk={nativo:true,nuovoApk:()=>JSON.parse(localStorage.getItem('apk_nuovo')||'null')}")
    ok(pg.evaluate("(()=>{const n=NativoApk.nuovoApk();return !!n})()"),"avviso presente prima del controllo")
    ok(not errs,"nessun errore: "+str(errs[:2])); b.close()
print("KO" if ko else "OK"); raise SystemExit(ko)
