# v344: comportamento da app Android: niente selezione col tasto lungo (eccezioni: campi, chat, documenti), niente menu, ripristino
# uso: server su 8937: cd docs && python3 -m http.server 8937
from playwright.sync_api import sync_playwright
ko=0
def ok(c,t):
    global ko; print(("  ✓ " if c else "  ✗ ")+t); ko+= (not c)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.add_init_script("localStorage.setItem('bib_auto','0')")
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8937/index.html"); pg.wait_for_timeout(2000)
    pg.evaluate("""void (()=>{const d=document.createElement('div');d.id='t';d.innerHTML='<p id=a>testo</p><input id=i><div class="msg a"><span id=m>risposta</span></div><pre id=pr>x</pre>';document.body.appendChild(d)})()""")
    us=lambda s:pg.evaluate("s=>getComputedStyle(document.querySelector(s)).userSelect",s)
    ok(pg.evaluate("document.body.classList.contains('nat-on')"),"acceso di serie")
    ok(us("#a")=="none","il testo normale non si seleziona: "+us("#a"))
    ok(us("#i")=="text" and us("#pr")=="text","campi e testi di lettura restano selezionabili")
    ok(us("#m")=="none","la chat si seleziona dal menu a pressione lunga («Seleziona il testo»)")
    pg.evaluate("document.querySelector('.msg').classList.add('lp-sel')"); ok(us("#m")=="text","dopo «Seleziona il testo» si può selezionare")
    pg.evaluate("void (()=>{window.__c=[];['#a','#i','#m'].forEach(s=>{const e=new MouseEvent('contextmenu',{bubbles:true,cancelable:true});document.querySelector(s).dispatchEvent(e);window.__c.push(e.defaultPrevented)})})()")
    ok(pg.evaluate("window.__c")==[True,False,False] or pg.evaluate("window.__c")==[True,False,True],"menu del tasto lungo bloccato solo fuori dalle eccezioni: "+str(pg.evaluate("window.__c")))
    ok(pg.evaluate("getComputedStyle(document.documentElement).touchAction")=="pan-x pan-y","niente pizzico fuori da mappa, 3D e documenti")
    pg.fill("#i","ciao"); pg.evaluate("document.querySelector('#i').select()")
    ok(pg.evaluate("window.getSelection().toString()||document.querySelector('#i').value.slice(document.querySelector('#i').selectionStart,document.querySelector('#i').selectionEnd)")=="ciao","selezione e copia nei campi funzionano")
    pg.evaluate("Aspetto.apri()"); pg.wait_for_timeout(400)
    pg.evaluate("document.querySelector('[data-asp-nat]').click()"); pg.wait_for_timeout(300)
    ok(us("#a")!="none" and not pg.evaluate("document.body.classList.contains('nat-on')"),"spento dal pannello torna come prima")
    pg.evaluate("document.querySelector('[data-asp-nat]').click()"); pg.wait_for_timeout(300)
    ok(us("#a")=="none","riacceso")
    # v346: nero puro e trasparenza
    pg.evaluate("Aspetto.apri()"); pg.wait_for_timeout(300)
    pg.evaluate("document.querySelector('[data-asp-amoled]').click()"); pg.wait_for_timeout(200)
    ok(pg.evaluate("document.body.classList.contains('asp-amoled')"),"nero puro acceso dal pannello")
    pg.evaluate("""void (()=>{const r=document.querySelector('[data-asp-trasp]');r.value=0.7;r.dispatchEvent(new Event('input',{bubbles:true}))})()"""); pg.wait_for_timeout(200)
    ok(pg.evaluate("document.body.classList.contains('asp-tr')"),"la trasparenza delle schede si applica")
    pg.evaluate("document.querySelector('[data-asp-reset]').click()"); pg.wait_for_timeout(300)
    ok(not pg.evaluate("document.body.classList.contains('asp-amoled')") and not pg.evaluate("document.body.classList.contains('asp-tr')"),"Ripristina li spegne")
    ok(not errs,"nessun errore "+str(errs[:2]))
    b.close()
raise SystemExit(1 if ko else 0)
