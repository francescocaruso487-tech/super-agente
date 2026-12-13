# v316: riquadri della Home a misura: pressione lunga → Compatto / Largo / Sposta / Nascondi
# uso: server su 8929: cd docs && python3 -m http.server 8929
from playwright.sync_api import sync_playwright
ko=0
def ok(c,t):
    global ko; print(("  ✓ " if c else "  ✗ ")+t); ko+= (not c)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.add_init_script("localStorage.setItem('bib_auto','0')")
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8929/index.html"); pg.wait_for_timeout(2000)
    def lungo(k):
        pg.evaluate("""k=>{const s=document.querySelector('#home-box [data-hm-w="'+k+'"] h3');s.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))}""",k); pg.wait_for_timeout(750)
    ks=pg.evaluate("[...document.querySelectorAll('#home-box .hm-w[data-hm-w]')].map(x=>x.dataset.hmW).filter(k=>k!='barra'&&k!='comando')")
    k=ks[0]; ok(len(ks)>=3,"ci sono i riquadri: "+",".join(ks[:4]))
    lungo(k); ok(pg.evaluate("!!document.querySelector('#hm-menu-riq')"),"tenendo premuto compare il menu del riquadro")
    pg.evaluate("document.querySelector('#hm-menu-riq [data-hm-dim][data-v=\"0\"]').click()"); pg.wait_for_timeout(300)
    ok(pg.evaluate("document.querySelector('#home-box [data-hm-w=\"%s\"]').dataset.sz"%k)=="0","il riquadro diventa compatto")
    lungo(k); pg.evaluate("document.querySelector('#hm-menu-riq [data-hm-muovi][data-v=\"1\"]').click()"); pg.wait_for_timeout(300)
    ks2=pg.evaluate("[...document.querySelectorAll('#home-box .hm-w[data-hm-w]')].map(x=>x.dataset.hmW)")
    ok(ks2.index(k)>ks.index(k),"«Sposta giù» lo sposta")
    lungo(k); pg.evaluate("document.querySelector('#hm-menu-riq [data-hm-nascondi]').click()"); pg.wait_for_timeout(300)
    ok(pg.evaluate("!document.querySelector('#home-box [data-hm-w=\"%s\"]')"%k),"«Nascondi» lo toglie dalla Home")
    pg.evaluate("document.querySelector('[data-hm-pers]').click()"); pg.wait_for_timeout(300)
    ok(pg.evaluate("!!document.querySelector('[data-hm-on=\"%s\"]')"%k),"resta ritrovabile in «Personalizza la Home»")
    ok(not errs,"nessun errore di pagina "+str(errs[:2]))
    b.close()
raise SystemExit(1 if ko else 0)
