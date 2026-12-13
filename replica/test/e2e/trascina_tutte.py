# v372: lo spostamento si SALVA in tutte le schermate (Studio, Notizie, Cerca, Altro, barra in basso) e il dock non fa scorrere la pagina. Server su 8970: cd docs && python3 -m http.server 8970
from playwright.sync_api import sync_playwright
ko=0
def ok(c,t):
    global ko; print(("  ✓ " if c else "  ✗ ")+t); ko+= (not c)
def tocca(cdp,tipo,x,y): cdp.send("Input.dispatchTouchEvent",{"type":tipo,"touchPoints":([{"x":x,"y":y,"id":1}] if tipo!="touchEnd" else [])})
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},has_touch=True,service_workers="block"); ctx.add_init_script("localStorage.setItem('bib_auto','0');localStorage.setItem('ed_on','1')")
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8970/index.html"); pg.wait_for_timeout(2500); ev=pg.evaluate; cdp=ctx.new_cdp_session(pg)
    ORD="""(tab)=>{const C={studio:'#studio-box',novita:'#tab-novita',archivio:'#tab-archivio'}[tab],c=document.querySelector(C);const B=[...c.children].filter(e=>e.nodeType===1&&!e.hasAttribute('data-mod-ui')&&e.offsetHeight>0&&e.offsetHeight<innerHeight*0.6);return B.sort((a,b)=>a.getBoundingClientRect().top-b.getBoundingClientRect().top).map(e=>Modifica.chiaveDi(tab,e))}"""
    for tab in ["studio","novita","archivio"]:
        ev("localStorage.removeItem('aspetto')"); pg.reload(); pg.wait_for_timeout(2200); ev("vaiTab('%s')"%tab); pg.wait_for_timeout(900)
        o0=pg.evaluate(ORD,tab)
        if len(o0)<2: print("  - %s: meno di 2 blocchi, salto"%tab); continue
        ev("window.scrollTo(0,0)"); pg.wait_for_timeout(200)
        # prende l'ultimo blocco visibile nello schermo e lo porta in cima
        info=ev("""(tab)=>{const C={studio:'#studio-box',novita:'#tab-novita',archivio:'#tab-archivio'}[tab],c=document.querySelector(C);const B=[...c.children].filter(e=>e.nodeType===1&&!e.hasAttribute('data-mod-ui')&&e.offsetHeight>0&&e.offsetHeight<innerHeight*0.6).filter(e=>{const r=e.getBoundingClientRect();return r.top>140&&r.bottom<innerHeight-120});const e=B[B.length-1],f=B[0];if(!e||e===f)return null;const r=e.getBoundingClientRect(),t=f.getBoundingClientRect();return {k:Modifica.chiaveDi(tab,e),x:r.left+r.width/2,y:r.top+14,ty:t.top+4}}""",tab)
        if not info: print("  - %s: nessun blocco spostabile in vista, salto"%tab); continue
        tocca(cdp,"touchStart",info["x"],info["y"]); pg.wait_for_timeout(500)
        steps=14
        for i in range(1,steps+1): tocca(cdp,"touchMove",info["x"],info["y"]+(info["ty"]-info["y"])*i/steps); pg.wait_for_timeout(40)
        tocca(cdp,"touchEnd",0,0); pg.wait_for_timeout(700)
        o1=pg.evaluate(ORD,tab); ok(o1!=o0 and o1.index(info["k"])<o0.index(info["k"]),"%s: il blocco «%s» si è spostato (%d → %d)"%(tab,info["k"],o0.index(info["k"]),o1.index(info["k"])))
        sal=ev("JSON.stringify(((JSON.parse(localStorage.getItem('aspetto')||'{}').blk||{})['%s']||{}).ord||[])"%tab); ok(info["k"] in sal,"%s: è salvato subito"%tab)
        pg.reload(); pg.wait_for_timeout(2500); ev("vaiTab('%s')"%tab); pg.wait_for_timeout(1200)
        o2=pg.evaluate(ORD,tab); ok(o2.index(info["k"])<=o0.index(info["k"])-1 and o2.index(info["k"])==o1.index(info["k"]),"%s: dopo il riavvio l'ordine resta (%s)"%(tab,[x.split(':')[0][:10] for x in o2[:4]]))
        ev("vaiTab('home')"); pg.wait_for_timeout(300); ev("vaiTab('%s')"%tab); pg.wait_for_timeout(900)
        o3=pg.evaluate(ORD,tab); ok(o3==o2,"%s: dopo aver cambiato schermata resta"%tab)
    # dock: trascinare un'icona NON fa scorrere la pagina
    ev("localStorage.removeItem('aspetto')"); pg.reload(); pg.wait_for_timeout(2200); ev("vaiTab('studio')"); pg.wait_for_timeout(800); ev("window.scrollTo(0,300)"); pg.wait_for_timeout(300)
    y0=ev("scrollY"); r=ev("(()=>{const r=document.querySelector('.bottom [data-tab=altro]').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()")
    bar0=ev("[...document.querySelectorAll('.bottom > button[data-tab]')].sort((a,b)=>a.getBoundingClientRect().left-b.getBoundingClientRect().left).map(e=>e.dataset.tab)")
    tocca(cdp,"touchStart",r[0],r[1]); pg.wait_for_timeout(500)
    for i in range(1,11): tocca(cdp,"touchMove",r[0]-i*28,r[1]); pg.wait_for_timeout(60)
    pg.wait_for_timeout(1200)  # tenuto lì, in fondo allo schermo: prima la pagina scendeva da sola
    y1=ev("scrollY"); ok(abs(y1-y0)<3,"dock: durante lo spostamento la pagina non scorre (%s → %s)"%(y0,y1))
    tocca(cdp,"touchEnd",0,0); pg.wait_for_timeout(600)
    bar1=ev("[...document.querySelectorAll('.bottom > button[data-tab]')].sort((a,b)=>a.getBoundingClientRect().left-b.getBoundingClientRect().left).map(e=>e.dataset.tab)")
    ok(bar1!=bar0,"dock: l'icona si è spostata (%s → %s)"%(bar0,bar1))
    pg.reload(); pg.wait_for_timeout(2500)
    bar2=ev("[...document.querySelectorAll('.bottom > button[data-tab]')].sort((a,b)=>a.getBoundingClientRect().left-b.getBoundingClientRect().left).map(e=>e.dataset.tab)")
    ok(bar2==bar1,"dock: dopo il riavvio l'ordine resta")
    ok(not errs,"nessun errore %s"%errs[:2]); b.close()
print("FALLITE %d"%ko if ko else "TUTTO OK"); raise SystemExit(1 if ko else 0)
