# v367: lo spostamento col dito SI SALVA (anche se Android manda «pointercancel»), resta dopo il ricarico e cambiando profilo. Server su 8962: cd docs && python3 -m http.server 8962
from playwright.sync_api import sync_playwright
ko=0
def ok(c,t):
    global ko; print(("  ✓ " if c else "  ✗ ")+t); ko+= (not c)
def tocca(cdp,tipo,x,y): cdp.send("Input.dispatchTouchEvent",{"type":tipo,"touchPoints":([{"x":x,"y":y,"id":1}] if tipo!="touchEnd" else [])})
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},has_touch=True,service_workers="block"); ctx.add_init_script("localStorage.setItem('bib_auto','0');localStorage.setItem('ed_on','1')")
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8962/index.html"); pg.wait_for_timeout(2500); cdp=ctx.new_cdp_session(pg)
    ordine=lambda: pg.evaluate("[...document.querySelectorAll('#home-box > .hm-w[data-hm-w]')].map(e=>e.dataset.hmW)")
    def trascina(cancella):
        o=ordine(); a=o[-2]
        pg.evaluate("(k)=>document.querySelector('#home-box [data-hm-w=\"'+k+'\"] h3').scrollIntoView({block:'center'})",a); pg.wait_for_timeout(300)
        r=pg.evaluate("(k)=>{const r=document.querySelector('#home-box [data-hm-w=\"'+k+'\"]').getBoundingClientRect();return [r.left+r.width/2,r.top+12]}",a)
        tocca(cdp,"touchStart",r[0],r[1]); pg.wait_for_timeout(500)
        for i in range(1,13): tocca(cdp,"touchMove",r[0],max(40,r[1]-i*40)); pg.wait_for_timeout(40)
        if cancella: pg.evaluate("document.dispatchEvent(new PointerEvent('pointercancel',{bubbles:true}))"); pg.wait_for_timeout(100); tocca(cdp,"touchMove",r[0],70); pg.wait_for_timeout(100)
        tocca(cdp,"touchEnd",0,0); pg.wait_for_timeout(600); return o,a
    for cancella in (False,True):
        pg.evaluate("localStorage.removeItem('home_w')"); pg.reload(); pg.wait_for_timeout(2000)
        o0,a=trascina(cancella); o1=ordine()
        ok(o1.index(a)<o0.index(a),"%s: col dito il riquadro «%s» si sposta (%d → %d)"%("con pointercancel" if cancella else "tocco normale",a,o0.index(a),o1.index(a)))
        sal=pg.evaluate("(JSON.parse(localStorage.getItem('home_w')||'{}').ord||[]).join()")
        ok(sal!="" and sal.split(",").index(a)<o0.index(a)+1,"e viene salvato subito")
        pg.reload(); pg.wait_for_timeout(2000); ok(ordine()==o1,"dopo il ricarico l'ordine resta")
        pg.evaluate("vaiTab('studio')"); pg.wait_for_timeout(300); pg.evaluate("vaiTab('home')"); pg.wait_for_timeout(500); ok(ordine()==o1,"dopo aver cambiato schermata resta")
        pg.evaluate("HOME.applicaProfilo('casa')"); pg.wait_for_timeout(300); pg.evaluate("HOME.applicaProfilo('lavoro')"); pg.wait_for_timeout(500)
        ok(ordine()==o1,"dopo aver cambiato profilo e tornato resta (ordine: %s)"%ordine()[:4])
    ok(not errs,"nessun errore %s"%errs[:2]); b.close()
print("FALLITE %d"%ko if ko else "TUTTO OK"); raise SystemExit(1 if ko else 0)
