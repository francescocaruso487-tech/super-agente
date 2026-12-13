# v354: liste di scelte (segmenti / a capo / foglio con ricerca). Server su 8947: cd docs && python3 -m http.server 8947
from playwright.sync_api import sync_playwright
ko=0
def ok(c,t):
    global ko; print(("  ✓ " if c else "  ✗ ")+t); ko+= (not c)
def riga(n): return "".join(f'<button class="chip{" on" if i==0 else ""}" data-x="{i}">Voce {i}</button>' for i in range(n))
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.add_init_script("localStorage.setItem('bib_auto','0')")
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8947/index.html"); pg.wait_for_timeout(1800)
    pg.evaluate("""(h)=>{document.querySelector('#tab-home').insertAdjacentHTML('beforeend','<div id=prova><div class="chips" id="r3">'+h[0]+'</div><div class="chips" id="r10">'+h[1]+'</div><div class="chips" id="r30">'+h[2]+'</div></div>');window.__c=null;document.querySelector('#r30').addEventListener('click',e=>{const c=e.target.closest('.chip');if(c)window.__c=c.dataset.x})}""",[riga(3),riga(10),riga(30)]); pg.wait_for_timeout(500)
    cl=lambda s: pg.evaluate("(s)=>document.querySelector(s).className",s)
    ok("sc-seg" in cl("#r3"),"3 voci → segmenti"); ok("sc-wrap" in cl("#r10"),"10 voci → a capo, niente scorrimento")
    ok("sc-nasc" in cl("#r30") and pg.evaluate("!!document.querySelector('#r30').previousElementSibling.classList.contains('sc-pick')"),"30 voci → un tasto che apre il foglio")
    ok(pg.evaluate("getComputedStyle(document.querySelector('#r10')).overflowX")!="auto","la riga a capo non scorre di lato")
    pg.click("#r30 >> xpath=preceding-sibling::button[1]"); pg.wait_for_timeout(300)
    ok(pg.evaluate("document.querySelectorAll('.pp-lista .pp-voce').length")==30,"nel foglio ci sono TUTTE le 30 voci")
    pg.fill(".pp-cerca","Voce 27"); pg.wait_for_timeout(200); ok(pg.evaluate("document.querySelectorAll('.pp-lista .pp-voce').length")==1,"la ricerca filtra")
    pg.click(".pp-lista .pp-voce"); pg.wait_for_timeout(300); ok(pg.evaluate("window.__c")=="27","scegliendo, il chip vero viene premuto")
    pg.evaluate("Scelte.salva({modo:'scroll',seg:4,wrap:14})"); pg.evaluate("Scelte.tratta()"); pg.wait_for_timeout(200); ok(pg.evaluate("!document.querySelector('.sc-pick')"),"modo «scorri di lato» = come prima")
    pg.evaluate("Scelte.ripristina()"); pg.wait_for_timeout(200); ok(pg.evaluate("Scelte.cfg().modo")=="auto","Ripristina")
    ok(not errs,"nessun errore "+str(errs[:2])); b.close()
raise SystemExit(1 if ko else 0)
