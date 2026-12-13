# v362: trascinamento diretto: tocco lungo + movimento sposta; tocco lungo fermo = menu; scorrimento normale intatto. Server su 8956: cd docs && python3 -m http.server 8956
from playwright.sync_api import sync_playwright
ko=0
def ok(c,t):
    global ko; print(("  ✓ " if c else "  ✗ ")+t); ko+= (not c)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.add_init_script("localStorage.setItem('bib_auto','0');localStorage.setItem('ed_on','1')")
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8956/index.html"); pg.wait_for_timeout(2500)
    ordine=lambda: pg.evaluate("[...document.querySelectorAll('#home-box > .hm-w[data-hm-w]')].map(e=>e.dataset.hmW)")
    o0=ordine(); ok(len(o0)>=4,"riquadri in Home: %s"%o0)
    a,bk=o0[-2],o0[1]
    pg.evaluate("(k)=>document.querySelector('#home-box [data-hm-w=\"'+k+'\"] h3').scrollIntoView({block:'center'})",a); pg.wait_for_timeout(300)
    ra=pg.evaluate("(k)=>{const r=document.querySelector('#home-box [data-hm-w=\"'+k+'\"]').getBoundingClientRect();return [r.left+r.width/2,r.top+12]}",a)
    pg.mouse.move(ra[0],ra[1]); pg.mouse.down(); pg.wait_for_timeout(450)
    pg.mouse.move(ra[0],ra[1]-40,steps=4); pg.wait_for_timeout(100)
    ok(pg.evaluate("!!document.querySelector('.td-ghost')"),"tenendo premuto e muovendo compare la copia sollevata")
    ok(pg.evaluate("!document.querySelector('#lp-menu')"),"il menu a pressione non compare durante il trascinamento")
    pg.mouse.move(ra[0],60,steps=12); pg.wait_for_timeout(500)
    pg.mouse.up(); pg.wait_for_timeout(500)
    o1=ordine(); ok(o1!=o0 and o1.index(a)<o0.index(a),"dopo il rilascio il riquadro è stato spostato: %s → %s"%(o0.index(a),o1.index(a)))
    ok(pg.is_visible(".pp-toast"),"compare «Spostato» con Annulla")
    pg.click(".pp-toast button"); pg.wait_for_timeout(500); ok(ordine()==o0,"«Annulla» rimette l'ordine di prima")
    # tocco lungo fermo = menu
    pg.evaluate("window.scrollTo(0,0)"); pg.wait_for_timeout(200)
    r=pg.evaluate("(()=>{const e=document.querySelector('#home-box [data-hm-w=\"giornata\"],#home-box [data-hm-w=\"scadenze\"]');e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+10]})()")
    pg.mouse.move(r[0],r[1]); pg.mouse.down(); pg.wait_for_timeout(1000); pg.mouse.up(); pg.wait_for_timeout(300)
    ok(pg.evaluate("!!document.querySelector('#hm-menu-riq,#lp-menu')"),"tocco lungo fermo = si apre il menu")
    ok(not pg.evaluate("!!document.querySelector('.td-ghost')"),"…e non parte nessun trascinamento")
    pg.keyboard.press("Escape")
    # scorrimento normale
    pg.evaluate("window.scrollTo(0,0)"); y0=pg.evaluate("scrollY"); pg.mouse.move(200,600); pg.mouse.down(); pg.mouse.move(200,300,steps=6); pg.mouse.up(); 
    ok(not pg.evaluate("!!document.querySelector('.td-ghost')"),"un gesto rapido non innesca il trascinamento")
    # barra in basso
    bar0=pg.evaluate("[...document.querySelectorAll('.bottom > button[data-tab]')].map(e=>e.dataset.tab)")
    rb=pg.evaluate("(()=>{const r=document.querySelector('.bottom [data-tab=altro]').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()")
    rh=pg.evaluate("(()=>{const r=document.querySelector('.bottom [data-tab=home]').getBoundingClientRect();return [r.left+8,r.top+r.height/2]})()")
    pg.mouse.move(*rb); pg.mouse.down(); pg.wait_for_timeout(450); pg.mouse.move(rb[0]-30,rb[1],steps=3); pg.mouse.move(rh[0],rh[1],steps=10); pg.wait_for_timeout(300); pg.mouse.up(); pg.wait_for_timeout(500)
    bar1=pg.evaluate("[...document.querySelectorAll('.bottom > button[data-tab]')].sort((a,b)=>a.getBoundingClientRect().left-b.getBoundingClientRect().left).map(e=>e.dataset.tab)")
    ok(bar1[0]=="altro","la barra in basso si riordina trascinando: %s"%bar1)
    ok(pg.evaluate("document.body.dataset.tab")=="home","il tocco finale non ha cambiato scheda per sbaglio")
    ok(not errs,"nessun errore: %s"%errs[:2]); b.close()
raise SystemExit(1 if ko else 0)
