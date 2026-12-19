# 🗺️ mappa potenziata: GPS dallo Studio e nelle pratiche senza luogo, puntino blu, satellite, frane/alluvioni, pratiche e foto sulla mappa, punto salvato
import json, sys
sys.path.insert(0, __import__("os").path.dirname(__file__))
from playwright.sync_api import sync_playwright
PNG=bytes.fromhex("89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360000002000154a24f5d0000000049454e44ae426082")
O=[41030000,14294000]
def quad(y,x,h=200,w=200):
    pts=[(y,x),(y,x+w),(y+h,x+w),(y+h,x)]; out=[]; py,px=O
    for a,b in pts: out+= [a-py,b-px]; py,px=a,b
    return out
IDX={"c":"T999","n":"TESTOPOLI","d":"2026-12-01","o":O,"q":1000000,"fonte":"test","f":{"0005Z0":[0,0,400,400]},
     "p":[["0005Z0","1009",quad(41031000,14295000)],["0005Z0","1010",quad(41031000,14295200)]]}
COM=[["Testopoli","T999","TT"]]
PR=[{"id":"p1","fig":"geometra","team":[],"cliente":"","titolo":"Stima casa Testopoli","stato":"aperta","creata":1,"agg":1,"n":0,"imm":{"comune":"Testopoli","foglio":"5","particella":"1010"}},
    {"id":"p2","fig":"geometra","team":[],"cliente":"","titolo":"Cantiere senza indirizzo","stato":"aperta","creata":1,"agg":1,"n":0,"imm":{}}]
INIT="if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_scaletta','false');localStorage.setItem('ass_punto',JSON.stringify('x'));localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));localStorage.setItem('ass_pratiche',JSON.stringify(%s));}"%json.dumps(PR)
seen=[]
def rt(route):
    u=route.request.url
    if "arcgisonline" in u: seen.append("sat"); return route.fulfill(body=PNG,content_type="image/png")
    if "sinacloud" in u and "identify" in u:
        if "PAI_Frane" in u: return route.fulfill(json={"results":[{"layerId":0,"attributes":{"per_fr_ita":"Elevata P3"}}]},headers={"access-control-allow-origin":"*"})
        return route.fulfill(json={"results":[{"layerId":1,"layerName":"Scenario P2 pericolosità media"}]},headers={"access-control-allow-origin":"*"})
    if "sinacloud" in u: seen.append("ris"); return route.fulfill(body=PNG,content_type="image/png")
    if "tile.openstreetmap" in u or "ows01.php" in u: return route.fulfill(body=PNG,content_type="image/png")
    if "/data/catasto/T999.json" in u: return route.fulfill(json=IDX)
    if "/data/catasto/config.json" in u: return route.fulfill(json={"topic":"prova"})
    if "/data/comuni.json" in u: return route.fulfill(json=COM)
    if "geopoi_omi" in u: return route.fulfill(json=[],headers={"access-control-allow-origin":"*"})
    if "nominatim" in u: return route.fulfill(json={"address":{"town":"Testopoli"}},headers={"access-control-allow-origin":"*"})
    return route.continue_()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block",geolocation={"latitude":41.0311,"longitude":14.2953,"accuracy":8},permissions=["geolocation"])
    ctx.add_init_script("localStorage.setItem('mappa_ui','\"classica\"');" + INIT); ctx.route("**/*",rt)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500); ev=pg.evaluate
    def c(s): ev(f"document.querySelector('{s}').click()"); pg.wait_for_timeout(400)
    def info(): return ev("document.querySelector('#mp-info')?.innerText.replace(/\\n+/g,' | ')||''")
    ev("vaiTab('studio');aggiornaStudio()"); pg.wait_for_timeout(300)
    c('[data-ass-mappa]'); pg.wait_for_timeout(2500)
    v=ev("Mappa._vista()"); print("studio → GPS:", info()[:60], "| zoom", v and v["z"])
    print("segue:", ev("document.querySelector('[data-mp=qui].chip').classList.contains('on')"))
    n0=ev("Mappa._io()")
    ev("(()=>{const e=new Event('deviceorientationabsolute');e.alpha=270;e.absolute=true;window.dispatchEvent(e)})()"); pg.wait_for_timeout(400)
    n1=ev("Mappa._io()"); print("cono di direzione:", n0, "→", n1, "elementi sul puntino")
    assert n1==n0+1, "dopo la bussola compare il cono accanto al puntino"
    ev("localStorage.setItem('mappa_cono','false');Mappa.ridisegnaIo()"); pg.wait_for_timeout(200); assert ev("Mappa._io()")==n0, "con «cono» spento resta solo il puntino"
    ev("localStorage.removeItem('mappa_cono');Mappa.ridisegnaIo()"); pg.wait_for_timeout(200); assert ev("Mappa._io()")==n0+1, "riacceso torna il cono"; print("cono acceso/spento: ok")
    print("rischio:", ev("document.querySelector('#mp-ris')?.innerText"))
    print("chips:", ev("[...document.querySelectorAll('.mp-strati .chip')].map(x=>x.innerText).join(' | ')"))
    c('[data-mp-strato=sat]'); c('[data-mp-strato=rischio]'); pg.wait_for_timeout(1200)
    print("satellite e frane caricati:", "sat" in seen, "ris" in seen, "| legenda:", ev("!document.querySelector('#mp-leg').hidden"))
    # spillo pratica
    pg.wait_for_timeout(500)
    ev("(()=>{})()")
    print("larghezza ok:", ev("document.documentElement.scrollWidth<=412"))
    pg.screenshot(path="/tmp/mappa_studio.png")
    c('[data-mp-strato=sat]'); c('[data-mp-strato=rischio]')
    c('[data-mp=chiudi]')
    # pratica senza luogo → GPS, salva punto
    c('[data-ass-apri="p2"]'); c('[data-ass-mappa]'); pg.wait_for_timeout(2500)
    print("pratica senza luogo → GPS:", info()[:60])
    c('[data-mp=punto]'); pg.wait_for_timeout(300)
    P=ev("JSON.parse(localStorage.getItem('ass_pratiche'))[1]"); print("punto salvato:", P["imm"].get("coord"), P["imm"].get("coordDa"), P["imm"].get("comune"), "|", P["fatti"][-1]["t"][:80])
    c('[data-mp=chiudi]'); c('[data-ass-studio]')
    # spilli delle pratiche dallo Studio
    c('[data-ass-mappa]'); pg.wait_for_timeout(2500)
    n=ev("Mappa._spilli ? Mappa._spilli() : -1"); print("spilli pratiche:", n)
    pg.screenshot(path="/tmp/mappa_spilli.png")
    print("errori:",errs); b.close()
