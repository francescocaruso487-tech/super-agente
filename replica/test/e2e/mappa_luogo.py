# 🧭 v216 motore delle mappe: scheda veloce al tocco, «Scheda completa» (vincoli, rischi, fasce con fonti), «📍 Il luogo» nella pratica,
# quadro dei vincoli nel Faldone, segnaposto LUOGO.* e dati della mappa ai tecnici SENZA coordinate. Server: cd docs && python3 -m http.server 8792
import sys, os, json, urllib.parse
sys.path.insert(0, os.path.dirname(__file__))
src=open(os.path.join(os.path.dirname(__file__),"mappa_gps.py"),encoding="utf-8").read().split("with sync_playwright()")[0]
exec(src)
CORS={"access-control-allow-origin":"*"}
ZONE={"aggiornato":"x","fonti":{},"z":{"testopoli|TT":{"s":"2","c":"C","gg":"1185","alt":"68"}}}
REG={"results":[{"layerName":"Vincolo idrogeologico","value":"1","attributes":{}},{"layerName":"Strumentazione urbanistica","value":"PRG","attributes":{"comune":"Testopoli","strumento":"PRG","anno":"1987"}}]}
# fiume a ~100 m a nord, cimitero (poligono) a ~180 m a sud
OVP={"elements":[{"type":"way","tags":{"waterway":"river","name":"Fiume Prova"},"geometry":[{"lat":41.0320,"lon":14.2940},{"lat":41.0320,"lon":14.2970}]},
     {"type":"way","tags":{"landuse":"cemetery"},"geometry":[{"lat":41.0295,"lon":14.2950},{"lat":41.0295,"lon":14.2960},{"lat":41.0290,"lon":14.2960},{"lat":41.0290,"lon":14.2950},{"lat":41.0295,"lon":14.2950}]}]}
chiamate=[]
def rt2(route):
    u=route.request.url
    if "/data/zone_comuni.json" in u: return route.fulfill(json=ZONE)
    if "geomaps.regione.campania.it" in u: chiamate.append("regione"); return route.fulfill(json=REG,headers=CORS)
    if "carto.cs.ingv.it" in u: chiamate.append("ingv"); return route.fulfill(json={"features":[{"attributes":{"ag":0.131,"lat":41.03,"lon":14.29}}]},headers=CORS)
    if "api.open-meteo.com" in u: chiamate.append("quota"); return route.fulfill(json={"elevation":[68.0]},headers=CORS)
    if "overpass" in u: chiamate.append("osm"); return route.fulfill(json=OVP,headers=CORS)
    return rt(route)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block",accept_downloads=True,geolocation={"latitude":41.0311,"longitude":14.2953,"accuracy":8},permissions=["geolocation"])
    ctx.add_init_script("localStorage.setItem('mappa_ui','\"classica\"');" + INIT); ctx.route("**/*",rt2)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500); ev=pg.evaluate
    def c(s): ev(f"document.querySelector('{s}').click()"); pg.wait_for_timeout(400)
    txt=lambda s: ev(f"(document.querySelector('{s}')?.innerText||'').replace(/\\n+/g,' | ')")
    ev("vaiTab('studio');aggiornaStudio()"); pg.wait_for_timeout(300)
    # 1) mappa dallo Studio: tocco su una particella → scheda veloce
    c('[data-ass-mappa]'); pg.wait_for_timeout(2000)
    ev("Mappa._tocco(41.0311, 14.2953)"); pg.wait_for_timeout(1500)
    print("scheda veloce:", txt('#mp-punto'))
    print("rischio (frane/alluvioni):", txt('#mp-ris')[:120])
    # 2) scheda completa
    c('[data-mp=scheda]'); pg.wait_for_timeout(2500)
    print("scheda completa, gruppi:", ev("[...document.querySelectorAll('#mp-info .geo-gr>b')].map(x=>x.innerText).join(' | ')"))
    for k in ["Vincolo idrogeologico","Cimitero","Corso d'acqua","Zona sismica","Controllo tra fonti","Zona climatica"]:
        print(" ", k, "→", ev(f"(()=>{{const r=[...document.querySelectorAll('#mp-info .geo-r')].find(x=>x.innerText.includes({json.dumps(k)}));return r?r.innerText.replace(/\\n+/g,' · ').slice(0,150):'MANCA'}})()"))
    print("larghezza ok:", ev("document.documentElement.scrollWidth<=412"))
    pg.screenshot(path="/tmp/scheda_punto.png")
    c('[data-mp=indietro-punto]'); print("torna al punto:", txt('#mp-info b')[:60]); c('[data-mp=chiudi]')
    # 3) pratica con foglio e particella: «📍 Il luogo» si compila da solo
    c('[data-ass-apri="p1"]'); c('[data-ptab="dati"]'); pg.wait_for_timeout(3500)
    print("il luogo nella pratica:", txt('.ass-luogo')[:200])
    P=ev("JSON.parse(localStorage.getItem('ass_pratiche'))[0]"); L=P.get("luogo") or {}
    print("salvato nella pratica:", len(L.get("righe",[])), "righe | punto dal centro della particella:", L.get("punto",{}).get("la") is not None)
    ia=ev("Geo.perIA(JSON.parse(localStorage.getItem('ass_pratiche'))[0].luogo)")
    print("ai tecnici: righe", ia.count("[M"), "| senza coordinate:", "41.03" not in ia and "14.29" not in ia and "UTM" not in ia)
    S=ev("Geo.segnaposto(JSON.parse(localStorage.getItem('ass_pratiche'))[0].luogo)")
    print("segnaposto:", {k:v[0][:40] for k,v in S.items() if k in ("LUOGO.ZONA_SISMICA","LUOGO.QUOTA","LUOGO.IDROGEOLOGICO","LUOGO.ZONA_CLIMATICA")})
    # 4) 🔄 aggiorna e 📄 quadro nel Faldone
    n0=len(chiamate); c('[data-ass-luogo-agg]'); pg.wait_for_timeout(2500); print("aggiorna rifà le domande:", len(chiamate)>n0)
    with pg.expect_download(timeout=8000) as d: c('[data-ass-luogo-doc]')
    print("quadro dei vincoli:", d.value.suggested_filename)
    pg.wait_for_timeout(800); print("nel Faldone:", ev("(async()=>{const r=await new Promise(ok=>{const q=indexedDB.open('assistenti');q.onsuccess=()=>ok(q.result);q.onerror=()=>ok(null)});return !!r})()"))
    pg.screenshot(path="/tmp/luogo_pratica.png", full_page=False)
    # 4b) cambio particella dalla mappa: la scheda vecchia non vale più e si rifà sul punto nuovo
    k0=ev("JSON.parse(localStorage.getItem('ass_pratiche'))[0].luogo.chiave")
    c('[data-ass-mappa]'); pg.wait_for_timeout(1500); ev("Mappa._tocco(41.03110, 14.29510)"); pg.wait_for_timeout(1200); c('[data-mp=usa]'); pg.wait_for_timeout(2500); c('[data-mp=chiudi]')
    P=ev("JSON.parse(localStorage.getItem('ass_pratiche'))[0]")
    print("cambio punto:", P["imm"].get("particella"), "| scheda rifatta sul punto nuovo:", P["luogo"].get("chiave")!=k0 and P["luogo"].get("chiave")==("%.5f,%.5f"%tuple(P["imm"]["coord"])))
    # 5) pratica senza luogo: invito a mettere il punto, niente richieste
    c('[data-ass-studio]'); c('[data-ass-apri="p2"]'); c('[data-ptab="dati"]'); pg.wait_for_timeout(800)
    print("pratica senza luogo:", txt('.ass-luogo')[:140])
    print("errori:",errs); b.close()
