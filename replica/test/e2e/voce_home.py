# v249: comandi vocali nella barra della Home. Server: cd docs && python3 -m http.server 8892
from playwright.sync_api import sync_playwright
KO=[]
def ok(c,t):
    print(("  ✓ " if c else "  ✗ ")+t)
    if not c: KO.append(t)
FAKE="""window.__dett='';window.SpeechRecognition=function(){this.start=()=>{setTimeout(()=>{this.onresult({results:[Object.assign([{transcript:window.__dett}],{isFinal:true})]});this.stop()},50)};this.stop=()=>setTimeout(()=>this.onend&&this.onend(),20)};"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.add_init_script(FAKE)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8892/"); pg.wait_for_timeout(1500); ev=pg.evaluate
    ev("vaiTab('home')"); pg.wait_for_timeout(400)
    ok(ev("!!document.querySelector('[data-hm-mic]')"),"tasto microfono presente")
    def dì(t):
        ev(f"window.__dett={t!r}"); ev("document.querySelector('[data-hm-mic]').click()"); pg.wait_for_timeout(500)
    dì("apri il catalogo"); ok(ev("!!document.querySelector('#cat-ov, [id*=cat][class*=sk-ov]')") or ev("document.querySelectorAll('.sk-ov').length")>0,"«apri il catalogo» apre il catalogo")
    ev("document.querySelectorAll('.sk-ov').forEach(x=>x.remove())")
    dì("apri mappe senza internet"); ok(ev("!!document.querySelector('#off-ov')"),"«mappe senza internet» apre il pannello")
    ev("MappeOffline.chiudi()")
    dì("profilo cantiere"); ok(ev("HOME.profilo()")=="cantiere","«profilo cantiere» cambia profilo")
    dì("apri le regole"); ok(ev("document.querySelectorAll('.sk-ov').length")>0,"«apri le regole» apre le regole")
    ok(not ev("document.querySelector('[data-hm-mic]').classList.contains('on')"),"il microfono torna a riposo")
    ok(not errs,f"nessun errore {errs}"); b.close()
print("TUTTO OK" if not KO else "FALLITI: "+"; ".join(KO))
