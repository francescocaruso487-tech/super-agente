# 🗺️ mappa catastale: ricerca foglio/particella, tocco, OMI con quotazioni, comune da preparare, pratica (dati, faldone, dettatura)
import json, re
from playwright.sync_api import sync_playwright
PNG=bytes.fromhex("89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360000002000154a24f5d0000000049454e44ae426082")
O=[41030000,14294000]
def quad(y,x,h=200,w=200):  # quadrato in micro-gradi, delta-codificato dall'origine
    pts=[(y,x),(y,x+w),(y+h,x+w),(y+h,x)]; out=[]; py,px=O
    for a,b in pts: out+= [a-py,b-px]; py,px=a,b
    return out
IDX={"c":"T999","n":"TESTOPOLI","d":"2026-12-01","o":O,"q":1000000,"fonte":"test","f":{"0005Z0":[0,0,400,400]},
     "p":[["0005Z0","1009",quad(41031000,14295000)],["0005Z0","1010",quad(41031000,14295200)]]}
COM=[["Testopoli","T999","TT"],["Altrove","A000","TT"],["Roma","H501","RM"]]
ZONA={"cod":0,"dat":{"type":"FeatureCollection","features":[{"type":"Feature","properties":{"descZona":"TESTOPOLI Zona: B2","codCom":"T999","zona":"B2"},"geometry":{"type":"Polygon","coordinates":[[[14.29,41.02],[14.31,41.02],[14.31,41.04],[14.29,41.04],[14.29,41.02]]]}}]}}
STAMPA=open(str(__import__("pathlib").Path(__file__).resolve().parents[3]/"replica/sonde/stampaomi_R.html"),encoding="utf-8",errors="replace").read()
PR=[{"id":"p1","fig":"geometra","team":[],"cliente":"","titolo":"Stima casa Testopoli","stato":"aperta","creata":1,"agg":1,"n":0,"imm":{"comune":"Testopoli","foglio":"5","particella":"1010"}},
    {"id":"p2","fig":"geometra","team":[],"cliente":"","titolo":"Pratica dettata","stato":"aperta","creata":1,"agg":1,"n":0,"imm":{}}]
INIT="if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_scaletta','false');localStorage.setItem('ass_punto',JSON.stringify('x'));localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));localStorage.setItem('ass_pratiche',JSON.stringify(%s));}"%json.dumps(PR)
ntfy=[]
def rt(route):
    u=route.request.url
    if "tile.openstreetmap" in u or "ows01.php" in u: return route.fulfill(body=PNG,content_type="image/png")
    if "/data/catasto/T999.json" in u: return route.fulfill(json=IDX)
    if "/data/catasto/A000.json" in u: return route.fulfill(status=404,body="")
    if "/data/catasto/config.json" in u: return route.fulfill(json={"topic":"prova"})
    if "/data/comuni.json" in u: return route.fulfill(json=COM)
    if "ntfy.sh" in u: ntfy.append(route.request.post_data); return route.fulfill(json={"id":"x"})
    if "richiesta=5" in u: return route.fulfill(json=[{"SEMESTRE":"20261"}],headers={"access-control-allow-origin":"*"})
    if "richiesta=6" in u: return route.fulfill(json=ZONA,headers={"access-control-allow-origin":"*"})
    if "richiesta=3" in u: return route.fulfill(json=[{"LINK_ZONA":"X1","FASCIA":"B","ZONA":"B2","DIZIONE":"CENTRO STORICO"}],headers={"access-control-allow-origin":"*"})
    if "richiesta=8" in u: return route.fulfill(json=[{"LINK_ZONA":"X1","DESCR_TIPOLOGIA":"Residenziale"}],headers={"access-control-allow-origin":"*"})
    if "stampaomi.php" in u: return route.fulfill(body=STAMPA,content_type="text/html",headers={"access-control-allow-origin":"*"})
    if "nominatim" in u and "reverse" in u: return route.fulfill(json={"address":{"town":"Altrove"}},headers={"access-control-allow-origin":"*"})
    if "nominatim" in u: return route.fulfill(json=[{"lat":"41.0312","lon":"14.2951","display_name":"Via Roma, Testopoli"}],headers={"access-control-allow-origin":"*"})
    return route.continue_()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.add_init_script("localStorage.setItem('mappa_ui','\"classica\"');" + INIT); ctx.route("**/*",rt)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500); ev=pg.evaluate
    def c(s): ev(f"document.querySelector('{s}').click()"); pg.wait_for_timeout(400)
    def info(): return ev("document.querySelector('#mp-info')?.innerText.replace(/\\n+/g,' | ')||''")
    ev("vaiTab('studio');aggiornaStudio()"); pg.wait_for_timeout(300)
    c('[data-ass-mappa]'); pg.wait_for_timeout(800); print("mappa aperta:", ev("!!document.querySelector('#mappa-sheet .ol-viewport')"))
    pg.fill("#mp-q","Testopoli foglio 5 particella 1009"); c('[data-mp=vai]'); pg.wait_for_timeout(1500)
    print("trovata:", info()[:200])
    print("quotazioni:", ev("[...document.querySelectorAll('.mp-q div')].map(x=>x.innerText.replace(/\\n/g,' ')).slice(0,2)"))
    print("evidenziata:", ev("Mappa._sel()"), "| vista:", ev("Mappa._vista()"))
    ev("Mappa._ruota(0.8)"); pg.wait_for_timeout(900); print("ruotata:", ev("Mappa._vista().r"), "| bussola:", ev("document.querySelector('.ol-rotate')?.className"))
    ev("Mappa._tocco(41.0311, 14.2953)"); pg.wait_for_timeout(1200); print("tocco:", info()[:90])
    pg.fill("#mp-q","5/1010"); c('[data-mp=vai]'); pg.wait_for_timeout(800); print("forma breve:", info()[:70])
    pg.fill("#mp-q","Testopoli foglio 5 particella 9999"); c('[data-mp=vai]'); pg.wait_for_timeout(600); print("inesistente:", ev("document.querySelector('#mp-msg').innerText")[:80])
    pg.fill("#mp-q","Altrove foglio 1 particella 2"); c('[data-mp=vai]'); pg.wait_for_timeout(1200); print("comune da preparare:", ev("document.querySelector('#mp-msg').innerText")[:120], "| richiesta al bot:", ntfy)
    ev("Mappa._tocco(41.0311, 14.2953)"); pg.wait_for_timeout(900)
    c('[data-mp=misura].chip'); r=ev("(()=>{const m=document.querySelector('#mp-map').getBoundingClientRect();return [m.x,m.y,m.width,m.height]})()")
    for dx,dy in [(0.3,0.3),(0.7,0.3),(0.7,0.7)]: pg.mouse.click(r[0]+r[2]*dx, r[1]+r[3]*dy); pg.wait_for_timeout(450)
    print("misura:", info()[:110]); c('[data-mp=misu-annulla]'); print("tolto uno:", info()[:40]); c('#mp-info [data-mp=misura]'); print("misura chiusa:", info()=="")
    ev("Mappa._tocco(41.0311, 14.2953)"); pg.wait_for_timeout(900)
    print("larghezza ok:", ev("document.documentElement.scrollWidth<=412"))
    c('[data-mp=nuova]'); pg.wait_for_timeout(500); print("nuova pratica:", ev("document.querySelector('#ass-tit')?.value"), "| mappa chiusa:", ev("!document.querySelector('#mappa-sheet')"))
    # dalla pratica
    c('[data-ass-annn]'); c('[data-ass-apri="p1"]'); c('[data-ptab=dati]')
    print("bottone in Dati:", ev("document.querySelector('[data-ass-mappa].ass-propo')?.innerText"))
    c('[data-ass-mappa].ass-propo'); pg.wait_for_timeout(2000); print("apre sull'immobile:", info()[:70])
    c('[data-mp=usa]'); c('[data-mp=estratto]'); pg.wait_for_timeout(1500)
    print("bottoni:", ev("[...document.querySelectorAll('.mp-az .pop-btn')].map(x=>x.innerText)"))
    P=ev("JSON.parse(localStorage.getItem('ass_pratiche'))[0]"); print("imm:", {k:P['imm'].get(k) for k in ['comune','foglio','particella','supGrafica']}, "| omi:", (P['imm'].get('omi') or {}).get('zona'), "| fatto:", P['fatti'][-1]['t'][:110])
    svg=ev("Mappa._estrattoSVG()"); print("estratto:", "particella 1010" in svg, "CC BY" in svg, svg.count("<polygon"))
    ev("history.back()"); pg.wait_for_timeout(500); print("indietro 1 chiude il pannello:", ev("!!document.querySelector('#mappa-sheet') && document.querySelector('#mp-info').hidden")); ev("history.back()"); pg.wait_for_timeout(500); print("indietro 2 chiude la mappa:", ev("!document.querySelector('#mappa-sheet')"))
    c('[data-ptab=doc]')
    pg.wait_for_timeout(500); print("nel faldone:", ev("document.body.innerText.includes('Estratto di mappa')"))
    # dettatura → dati
    c('[data-ass-studio]'); c('[data-ass-apri="p2"]')
    ev("""(()=>{const i=document.querySelector('#ass-in'); i.value='Il cliente ha la casa al foglio 7 particella 12 sub 3'; i.dispatchEvent(new Event('input',{bubbles:true}));})()"""); c('[data-ass-wa=ass-in]'); pg.wait_for_timeout(800)
    print("dettato → dati:", ev("JSON.parse(localStorage.getItem('ass_pratiche'))[1].imm"))
    print("errori:",errs); b.close()
