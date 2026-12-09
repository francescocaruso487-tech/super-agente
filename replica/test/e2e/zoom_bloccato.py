# v222: il pizzico non ingrandisce più l'app (porta 8799), ma la mappa si ingrandisce ancora con due dita; testo più grande dal tema
from playwright.sync_api import sync_playwright
import os, base64
IFC=base64.b64encode(open(os.path.join(os.path.dirname(__file__),'dati','esempio.ifc'),'rb').read()).decode()
INIT="if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_ultimo_backup',Date.now());}"
def pizzico(cdp, x, y, d0=40, d1=160, passi=12):
    pt=lambda d:[{"x":x-d/2,"y":y,"id":1},{"x":x+d/2,"y":y,"id":2}]
    cdp.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":pt(d0)})
    for i in range(1,passi+1): cdp.send("Input.dispatchTouchEvent",{"type":"touchMove","touchPoints":pt(d0+(d1-d0)*i/passi)})
    cdp.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[]})
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},device_scale_factor=2,is_mobile=True,has_touch=True,service_workers="block"); ctx.add_init_script(INIT)
    ctx.route("**/tile.openstreetmap.org/**",lambda r:r.fulfill(status=204,body=""))
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e))); ev=pg.evaluate
    pg.goto("http://localhost:8799/"); pg.wait_for_timeout(1500); cdp=ctx.new_cdp_session(pg)
    ev("vaiTab('studio')"); pg.wait_for_timeout(500)
    # pizzico del browser (come le dita sullo schermo) fuori dalla mappa
    cdp.send("Input.synthesizePinchGesture",{"x":200,"y":400,"scaleFactor":2.0}); pg.wait_for_timeout(600)
    print("pizzico per ingrandire, scala app:", ev("visualViewport.scale"))
    cdp.send("Input.synthesizePinchGesture",{"x":200,"y":400,"scaleFactor":0.5}); pg.wait_for_timeout(600)
    print("pizzico per rimpicciolire, scala app:", ev("visualViewport.scale"), "| larghezza:", ev("document.documentElement.scrollWidth"))
    pizzico(cdp,200,400); pg.wait_for_timeout(400); print("due dita fuori dalla mappa, scala app:", ev("visualViewport.scale"))
    # mappa: si ingrandisce ancora con due dita
    pg.add_script_tag(url="http://localhost:8799/vendor/ol/ol.js")
    ev("(()=>{const M=ol.Map;window._mappe=[];ol.Map=class extends M{constructor(o){super(o);window._mappe.push(this)}}})()")
    ev("Mappa.apri()"); pg.wait_for_timeout(2000)
    z0=ev("_mappe[0].getView().getZoom()")
    r=ev("(()=>{const r=document.querySelector('#mp-map').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()")
    pizzico(cdp,r[0],r[1]); pg.wait_for_timeout(1200)
    z1=ev("_mappe[0].getView().getZoom()")
    print("mappa: zoom prima", round(z0,2), "dopo", round(z1,2), "->", "si ingrandisce" if z1>z0+0.3 else "FERMA")
    print("scala app con la mappa aperta:", ev("visualViewport.scale"))
    ev("Mappa.chiudi()"); pg.wait_for_timeout(300)
    # visore 3D: si ingrandisce ancora con due dita (il modello occupa più pixel)
    ev("b=>{const a=Uint8Array.from(atob(b),c=>c.charCodeAt(0));window._ifc=new Blob([a])}", IFC)
    ev("BIM.apri(window._ifc,'esempio.ifc')"); pg.wait_for_function("BIM.stato() && (BIM.stato().pronto || BIM.stato().errore)", timeout=90000); pg.wait_for_timeout(800)
    pieni="(()=>{const c=document.querySelector('.bim-c canvas'),k=document.createElement('canvas');k.width=200;k.height=200;const x=k.getContext('2d');x.drawImage(c,0,0,200,200);const d=x.getImageData(0,0,200,200).data;let n=0;for(let i=0;i<d.length;i+=4)if(Math.abs(d[i]-238)+Math.abs(d[i+1]-241)+Math.abs(d[i+2]-246)>30)n++;return n})()"
    a0=ev(pieni); r=ev("(()=>{const r=document.querySelector('.bim-c').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()")
    pizzico(cdp,r[0],r[1],60,240,16); pg.wait_for_timeout(1500); a1=ev(pieni)
    print("3D: pixel del modello prima", a0, "dopo", a1, "->", "si ingrandisce" if a1>a0*1.2 else "FERMO", "| scala app:", ev("visualViewport.scale"))
    ev("BIM.chiudi()"); pg.wait_for_timeout(300)
    # dimensione del testo
    fs=lambda: ev("parseFloat(getComputedStyle(document.body).fontSize)")
    a=fs(); ev("document.getElementById('btn-tema').click()"); pg.wait_for_timeout(400)
    print("scelte testo:", ev("[...document.querySelectorAll('.sw-ts button')].map(b=>b.textContent+(b.classList.contains('on')?'*':''))"))
    ev("document.querySelector('[data-ts=\"1.25\"]').click()"); pg.wait_for_timeout(300)
    print("testo:", a, "->", fs(), "| larghezza:", ev("document.documentElement.scrollWidth"))
    pg.screenshot(path="/tmp/zoom_testo.png")
    pg.reload(); pg.wait_for_timeout(1500); print("dopo riapertura:", fs())
    ev("document.getElementById('btn-tema').click()"); pg.wait_for_timeout(300); ev("document.querySelector('[data-ts=\"1\"]').click()")
    print("errori:",errs); b.close()
