# v359: niente lampi grafici: le righe di scelte diventano segmenti SUBITO (stesso fotogramma) e il pannello Avvisi è allineato. Server su 8953: cd docs && python3 -m http.server 8953
from playwright.sync_api import sync_playwright
ko=0
def ok(c,t):
    global ko; print(("  ✓ " if c else "  ✗ ")+t); ko+= (not c)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.add_init_script("localStorage.setItem('bib_auto','0')")
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8953/index.html"); pg.wait_for_timeout(2500)
    r=pg.evaluate("""new Promise(res=>{const d=document.createElement('div');d.className='chips';d.innerHTML='<button class="chip">A</button><button class="chip">B</button><button class="chip">C</button>';document.body.appendChild(d);
      Promise.resolve().then(()=>setTimeout(()=>{}, 0)); requestAnimationFrame(()=>res(d.className))})""")
    ok("sc-seg" in r or "sc-wrap" in r,"una riga di chip nuova è già a segmenti al primo fotogramma: %s"%r)
    ok(pg.evaluate("getComputedStyle(document.querySelector('.card')||document.body).animationName")in("none",""),"le schede non rifanno l'animazione a ogni ridisegno")
    pg.evaluate("window.vaiTab('studio')"); pg.wait_for_timeout(400)
    t=pg.evaluate("(()=>{const x=[...document.querySelectorAll('[data-ass-avvisi-apri],[data-ass-avvisi]')];return x.length})()")
    pg.evaluate("void (()=>{const b=document.querySelector('[data-ass-avvisi]');if(b)b.click()})()"); pg.wait_for_timeout(500)
    tx=pg.evaluate("document.body.innerText"); ok("DUE canali" not in tx and "Installa l'app gratuita ntfy" not in tx,"il pannello Avvisi non parla più dei due canali ntfy")
    ok(not errs,"nessun errore: %s"%errs[:2]); b.close()
raise SystemExit(1 if ko else 0)
