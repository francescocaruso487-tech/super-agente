# v348: gesti, effetti, badge, griglia di Altro (idee da Nova Launcher). Server su 8942: cd docs && python3 -m http.server 8942
from playwright.sync_api import sync_playwright
ko=0
def ok(c,t):
    global ko; print(("  ✓ " if c else "  ✗ ")+t); ko+= (not c)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.add_init_script("localStorage.setItem('bib_auto','0')")
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8942/index.html"); pg.wait_for_timeout(2000)
    ok(pg.evaluate("Gesti.cfg().scorri")==False and pg.evaluate("Gesti.cfg().dt")=="","di serie i gesti sono spenti (niente scatti per sbaglio)")
    pg.evaluate("Gesti.apri()"); t=pg.inner_text("#gs-ov"); ok("Doppio tocco" in t and "Effetto" in t and "Badge" in t and "Ripristina" in t,"pannello completo")
    pg.select_option("[data-gs=dt]","archivio"); pg.wait_for_timeout(200)
    ok(pg.evaluate("Gesti.cfg().dt")=="archivio","scelta del doppio tocco salvata")
    pg.evaluate("Gesti.chiudi()")
    pg.evaluate("""void (()=>{const t=document.querySelector('.top');const ev=()=>t.dispatchEvent(new PointerEvent('pointerup',{bubbles:true}));ev();ev()})()"""); pg.wait_for_timeout(300)
    ok(pg.evaluate("document.body.dataset.tab")=="archivio","il doppio tocco sulla barra in alto apre Cerca")
    pg.evaluate("Gesti.apri()"); pg.select_option("[data-gs=eff]","fade"); pg.evaluate("Gesti.chiudi()"); pg.evaluate("vaiTab('studio')"); pg.wait_for_timeout(100)
    ok(pg.evaluate("document.querySelector('#tab-studio').classList.contains('gs-fade')"),"effetto di cambio scheda applicato")
    pg.evaluate("Gesti.apri()"); pg.select_option("[data-gs=alCol]","3"); pg.evaluate("Gesti.chiudi()"); pg.evaluate("vaiTab('altro')"); pg.wait_for_timeout(300)
    ok("repeat(3" in pg.evaluate("document.getElementById('gs-st').textContent"),"griglia di Altro a 3 colonne")
    pg.evaluate("Gesti.apri()"); pg.evaluate("document.querySelector('[data-gs-rip]').click()")
    ok(pg.evaluate("Gesti.cfg().dt")=="" and pg.evaluate("Gesti.cfg().alCol")==2,"Ripristina il predefinito")
    pg.evaluate("Gesti.chiudi()")

    # v351: gesti su OGNI voce (riga di Altro, tasto della barra)
    pg.evaluate("vaiTab('altro')"); pg.wait_for_timeout(300)
    k=pg.evaluate("Gesti.chiaveEl(document.querySelector('#tab-altro .ui-riga'))"); ok(k.startswith("k:"),"ogni riga ha una chiave stabile: "+k)
    pg.evaluate("(k)=>{Gesti.impostaIcona(k,'sx','home');Gesti.impostaIcona(k,'giu','studio');Gesti.impostaIcona(k,'ib','scadute')}",k)
    ok(pg.evaluate("(k)=>!!Gesti.cfg().gx[k].sx && !!Gesti.cfg().gx[k].giu",k),"azioni per sinistra e giù salvate")
    pg.evaluate("""void (()=>{const r=document.querySelector('#tab-altro .ui-riga');const o=r.getBoundingClientRect();const x=o.left+o.width/2,y=o.top+o.height/2;
      r.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:x,clientY:y}));r.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,clientX:x-90,clientY:y}))})()"""); pg.wait_for_timeout(300)
    ok(pg.evaluate("document.body.dataset.tab")=="home","scorrere a sinistra su una riga di Altro porta alla Home")
    ok("Home standard" in str(pg.evaluate("Gesti.azioni()")),"le azioni includono schermate e profili")
    n=pg.evaluate("Gesti.conta()"); ok(isinstance(n,dict) and "studio" in n,"i conteggi dei badge si calcolano: "+str(n))
    # icona della Home: gesto e badge
    pg.evaluate("vaiTab('home')"); pg.wait_for_timeout(800)
    k=pg.evaluate("(document.querySelector('#home-box [data-hm-sc]')||{dataset:{}}).dataset.hmSc")
    if k:
        pg.evaluate("k=>Gesti.impostaIcona(k,'ic','altro')",k); pg.evaluate("k=>Gesti.impostaIcona(k,'ib','scadute')",k)
        ok(pg.evaluate("Gesti.cfg().ic['%s']"%k)=="altro","il gesto dell'icona si salva")
        pg.evaluate("""k=>{const b=document.querySelector('#home-box [data-hm-sc="'+k+'"]');const r=b.getBoundingClientRect();const o={bubbles:true,clientX:r.x+r.width/2};b.dispatchEvent(new PointerEvent('pointerdown',{...o,clientY:r.y+r.height/2}));b.dispatchEvent(new PointerEvent('pointerup',{...o,clientY:r.y+r.height/2-80}))}""",k); pg.wait_for_timeout(300)
        ok(pg.evaluate("document.body.dataset.tab")=="altro","scorrendo in su sull'icona parte l'azione scelta")
    else: ok(True,"(nessuna icona nella Home in questo profilo)")
    ok(not errs,"nessun errore "+str(errs[:2]))
    b.close()
raise SystemExit(1 if ko else 0)
