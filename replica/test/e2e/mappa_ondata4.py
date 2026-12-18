# 🗺️ v221 quarta ondata: chip raccolte, tavola di inquadramento nel Faldone, arrivo in cantiere, zona senza internet, foto da Telegram sulla mappa.
# Server: cd docs && python3 -m http.server 8792
import sys, os, json
sys.path.insert(0, os.path.dirname(__file__))
src=open(os.path.join(os.path.dirname(__file__),"mappa_gps.py"),encoding="utf-8").read().split("with sync_playwright()")[0]
exec(src)
src3=open(os.path.join(os.path.dirname(__file__),"mappa_ondata3.py"),encoding="utf-8").read()
exec(src3[src3.index("import zlib"):src3.index("IMG=png()")]); IMG=png(16,16)
CORS={"access-control-allow-origin":"*"}; viste=[]
def rt2(route):
    u=route.request.url
    if "server.arcgisonline.com" in u: viste.append("sat"); return route.fulfill(body=IMG,content_type="image/png",headers=CORS)
    return rt(route)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block",geolocation={"latitude":41.03115,"longitude":14.29531,"accuracy":8},permissions=["geolocation"])
    ctx.add_init_script("localStorage.setItem('mappa_ui','\"classica\"');" + INIT); ctx.route("**/*",rt2)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500); ev=pg.evaluate
    def c(s): ev(f"document.querySelector('{s}').click()"); pg.wait_for_timeout(400)
    txt=lambda s: ev(f"(document.querySelector('{s}')?.innerText||'').replace(/\\n+/g,' | ')")
    ev("vaiTab('studio');aggiornaStudio()"); pg.wait_for_timeout(300)
    # 1) Studio → GPS vicino alla pratica p1 → proposta di cantiere
    c('[data-ass-mappa]'); pg.wait_for_timeout(4500)
    print("chip visibili:", ev("[...document.querySelectorAll('.mp-strati > .chip')].map(x=>x.innerText.trim()).join(' | ')"), "| righe:", ev("(()=>{const s=new Set([...document.querySelectorAll('.mp-strati > .chip')].map(x=>Math.round(x.getBoundingClientRect().top)));return s.size})()"))
    c('[data-mp=altri]'); print("altri strati:", ev("[...document.querySelectorAll('.mp-altri .chip')].map(x=>x.innerText.trim()).join(' | ')"))
    print("cantiere:", txt('#mp-info')[:160])
    c('[data-mp=cantiere-tempo]'); pg.wait_for_timeout(500)
    P=ev("JSON.parse(localStorage.getItem('ass_pratiche'))[0]"); print("aperta la pratica:", ev("!!document.querySelector('[data-ass-timer].on')"), "| tempo acceso:", bool((P.get("tempo") or {}).get("on")))
    # 2) tavola di inquadramento dalla mappa della pratica
    c('[data-ass-mappa]'); pg.wait_for_timeout(2500); ev("Mappa._tocco(41.0311, 14.2953)"); pg.wait_for_timeout(1200)
    c('[data-mp=tavola]'); pg.wait_for_timeout(3000); print("tavola:", ev("[...document.querySelectorAll('[data-mp=tavola]')].map(x=>x.innerText).join()"), "| satellite usato:", viste.count("sat")>0)
    # 3) zona senza internet
    c('[data-mp=altri]') if not ev("!document.querySelector('.mp-altri').hidden") else None
    c('[data-mp=offline]'); pg.wait_for_timeout(4000); print("offline:", txt('#mp-msg')[:120], "| in cache:", ev("caches.open('mappa-offline').then(c=>c.keys()).then(k=>k.length)"))
    c('[data-mp=chiudi]')
    print("larghezza ok:", ev("document.documentElement.scrollWidth<=412"))
    print("errori:",errs); b.close()
