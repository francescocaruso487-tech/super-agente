# 🗺️ v220 terza ondata: prova dell'epoca nel Faldone (+ domanda ai tecnici), appunti sulla mappa, rilievo camminando col GPS, visura e mappa.
# Server: cd docs && python3 -m http.server 8792
import sys, os, json
sys.path.insert(0, os.path.dirname(__file__))
src=open(os.path.join(os.path.dirname(__file__),"mappa_gps.py"),encoding="utf-8").read().split("with sync_playwright()")[0]
exec(src)
CORS={"access-control-allow-origin":"*"}
INIT2=INIT.replace("localStorage.setItem('ass_auto','false');","localStorage.setItem('ass_auto','false');localStorage.setItem('ass_ponte',JSON.stringify('https://ponte.test'));")
WB={str(i):{"itemTitle":f"World Imagery (Wayback {a}-06-1{i})","itemURL":"https://wayback.test/tile/%d/{level}/{row}/{col}"%i} for i,a in enumerate(["2014","2017","2020","2023","2025"])}
# PNG 8x8 per avere un'immagine vera
import zlib,struct
def png(w=8,h=8):
    raw=b"".join(b"\x00"+b"\x80\x90\x70"*w for _ in range(h)); ch=lambda t,d: struct.pack(">I",len(d))+t+d+struct.pack(">I",zlib.crc32(t+d)&0xffffffff)
    return b"\x89PNG\r\n\x1a\n"+ch(b"IHDR",struct.pack(">IIBBBBB",w,h,8,2,0,0,0))+ch(b"IDAT",zlib.compress(raw))+ch(b"IEND",b"")
IMG=png(); viste=[]
def rt2(route):
    u=route.request.url
    if "waybackconfig.json" in u: return route.fulfill(json=WB,headers=CORS)
    if "wayback.test/tile" in u: viste.append("wb"); return route.fulfill(body=IMG,content_type="image/png",headers=CORS)
    if u.startswith("https://ponte.test/aeree"): viste.append("pcn"); return route.fulfill(body=IMG,content_type="image/jpeg",headers=CORS)
    if u.startswith("https://ponte.test"): return route.fulfill(json={},headers=CORS)
    if "generativelanguage" in u or "openrouter" in u: viste.append("ia"); return route.fulfill(json={"candidates":[{"content":{"parts":[{"text":"Dal 2014 si vede il fabbricato."}]}}]},headers=CORS)
    return rt(route)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block",geolocation={"latitude":41.0311,"longitude":14.2953,"accuracy":8},permissions=["geolocation"])
    ctx.add_init_script("localStorage.setItem('mappa_ui','\"classica\"');" + INIT2); ctx.route("**/*",rt2)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500); ev=pg.evaluate
    def c(s): ev(f"document.querySelector('{s}').click()"); pg.wait_for_timeout(400)
    txt=lambda s: ev(f"(document.querySelector('{s}')?.innerText||'').replace(/\\n+/g,' | ')")
    ev("vaiTab('studio');aggiornaStudio()"); pg.wait_for_timeout(300)
    c('[data-ass-apri="p1"]'); c('[data-ass-mappa]'); pg.wait_for_timeout(2500)
    ev("Mappa._tocco(41.0311, 14.2953)"); pg.wait_for_timeout(1200)
    # appunto
    c('[data-mp=appunto]'); ev("document.querySelector('#mp-app-t').value='Pozzetto davanti al cancello'"); c('[data-mp=appunto-salva]')
    print("appunto:", txt('#mp-app'), "| spilli appunti:", ev("Mappa._spilliApp ? Mappa._spilliApp() : -1"))
    # prova dell'epoca
    c('[data-mp-strato=anni]'); pg.wait_for_timeout(800); c('[data-mp=epoca]'); pg.wait_for_timeout(4000)
    print("epoca:", txt('#mp-info')[:260], "| foto wb:", viste.count("wb")>0, "pcn:", viste.count("pcn"))
    pg.screenshot(path="/tmp/epoca.png")
    c('[data-mp-strato=anni]')
    # rilievo camminando: il GPS si sposta
    c('[data-mp=cammina]'); pg.wait_for_timeout(600)
    for la,lo in [(41.03110,14.29530),(41.03110,14.29560),(41.03135,14.29560),(41.03135,14.29530),(41.03111,14.29531)]:
        ctx.set_geolocation({"latitude":la,"longitude":lo,"accuracy":5}); pg.wait_for_timeout(1300)
    print("cammino:", txt('#mp-info small')[:140])
    c('[data-mp=cam-fine]'); print("fine:", txt('#mp-info small')[:120]); c('[data-mp=cam-salva]')
    P=ev("JSON.parse(localStorage.getItem('ass_pratiche'))[0]")
    print("salvati:", "appunti", len(P.get("appunti",[])), "| rilievo", (P["imm"].get("rilievoGps") or {}).get("area"), "| fatti:", [f["t"][:40] for f in P.get("fatti",[])][-2:])
    # domanda ai tecnici sulla prova dell'epoca
    c('[data-mp-strato=anni]'); pg.wait_for_timeout(500); ev("Mappa._tocco(41.0311, 14.2953)"); pg.wait_for_timeout(1000); c('[data-mp-strato=anni]'); pg.wait_for_timeout(600); c('[data-mp=epoca]'); pg.wait_for_timeout(3000)
    c('[data-mp=epoca-chiedi]'); pg.wait_for_timeout(3000)
    print("chiesto ai tecnici:", ev("!document.querySelector('#mappa-sheet')"), "| ultimo messaggio:", ev("(JSON.parse(localStorage.getItem('ass_p_p1')||'[]').filter(m=>m.r==='u').pop()||{}).t||''")[:90])
    # visura e mappa nei Dati
    c('[data-ptab="dati"]'); pg.wait_for_timeout(2500); print("visura e mappa:", txt('.ass-luogo')[:240])
    print("faldone:", ev("(A=>A)(document.querySelector('[data-ptab=doc]')?.innerText||'')"))
    print("errori:",errs); b.close()
