# v311: S Pen, DeX e tastiera: scorciatoie, palmo ignorato mentre c'è la penna, Home a due colonne sullo schermo largo
# uso: server su 8927: cd docs && python3 -m http.server 8927
from playwright.sync_api import sync_playwright
ko=0
def ok(c,t):
    global ko; print(("  ✓ " if c else "  ✗ ")+t); ko+= (not c)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":1280,"height":800},service_workers="block"); ctx.add_init_script("localStorage.setItem('bib_auto','0')")
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8927/index.html"); pg.wait_for_timeout(2000)
    ok(pg.evaluate("getComputedStyle(document.querySelector('#home-box')).display")=="grid","a schermo largo la Home usa la griglia a colonne")
    pg.keyboard.press("Alt+3"); pg.wait_for_timeout(500)
    ok(pg.evaluate("document.body.dataset.tab")=="studio","Alt+3 apre lo Studio")
    pg.keyboard.press("Control+k"); pg.wait_for_timeout(500)
    ok(pg.evaluate("document.body.dataset.tab")=="home" and pg.evaluate("document.activeElement.id")=="hm-q","Ctrl+K porta alla barra «Chiedi o comanda»")
    pg.evaluate("document.activeElement.blur()"); pg.keyboard.press("Alt+1"); pg.keyboard.press("/"); pg.wait_for_timeout(400)
    ok(pg.evaluate("document.activeElement.id")=="hm-q","«/» porta alla barra")
    # palmo: con la penna vicina il tocco su un disegno viene ignorato
    pg.evaluate("""(()=>{const c=document.createElement('canvas');c.id='tc';c.width=200;c.height=100;document.body.appendChild(c);window.__giu=[];c.addEventListener('pointerdown',e=>__giu.push(e.pointerType));})()""")
    pg.evaluate("""(()=>{const c=document.getElementById('tc');const mk=(t)=>new PointerEvent('pointerdown',{pointerType:t,bubbles:true,cancelable:true});Penna._penna();c.dispatchEvent(mk('touch'));c.dispatchEvent(mk('pen'));})()""")
    ok(pg.evaluate("__giu")==["pen"],"con la penna vicina il tocco del palmo sul disegno è ignorato: "+str(pg.evaluate("__giu")))
    ok(not errs,"nessun errore di pagina "+str(errs[:2]))
    b.close()
raise SystemExit(1 if ko else 0)
