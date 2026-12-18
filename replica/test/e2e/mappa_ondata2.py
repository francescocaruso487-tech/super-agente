# 🗺️ v218 seconda ondata: confinanti e capacità del lotto, sole e fotovoltaico (PVGIS dal ponte), profilo del terreno, giro dei sopralluoghi.
# Server: cd docs && python3 -m http.server 8792
import sys, os, json, urllib.parse
sys.path.insert(0, os.path.dirname(__file__))
src=open(os.path.join(os.path.dirname(__file__),"mappa_gps.py"),encoding="utf-8").read().split("with sync_playwright()")[0]
exec(src)
CORS={"access-control-allow-origin":"*"}
INIT2=INIT.replace("localStorage.setItem('ass_auto','false');","localStorage.setItem('ass_auto','false');localStorage.setItem('ass_ponte',JSON.stringify('https://ponte.test'));")
PV={"inputs":{"mounting_system":{"fixed":{"slope":{"value":34},"azimuth":{"value":-2}}}},"outputs":{"totals":{"fixed":{"E_y":1432.5,"H(i)_y":1900}},"monthly":{"fixed":[{"E_m":v} for v in [70,85,120,140,160,170,180,170,135,105,75,62]]}}}
viste=[]
def rt2(route):
    u=route.request.url
    if u.startswith("https://ponte.test/geo"):
        dest=urllib.parse.parse_qs(urllib.parse.urlparse(u).query)["u"][0]; viste.append(dest.split("?")[0])
        if "re.jrc.ec.europa.eu" in dest: return route.fulfill(json=PV,headers=CORS)
        if "open-meteo" in dest:
            n=len(urllib.parse.parse_qs(urllib.parse.urlparse(dest).query)["latitude"][0].split(","))
            return route.fulfill(json={"elevation":[60+i*0.5 for i in range(n)]},headers=CORS)
        return route.fulfill(json={},headers=CORS)
    if "api.open-meteo.com" in u:
        n=len(urllib.parse.parse_qs(urllib.parse.urlparse(u).query)["latitude"][0].split(","))
        return route.fulfill(json={"elevation":[60+i*0.5 for i in range(n)]},headers=CORS)
    return rt(route)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block",geolocation={"latitude":41.0311,"longitude":14.2953,"accuracy":8},permissions=["geolocation"])
    ctx.add_init_script("localStorage.setItem('mappa_ui','\"classica\"');" + INIT2); ctx.add_init_script("window.open=(u)=>{window.__aperto=u;return null}"); ctx.route("**/*",rt2)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500); ev=pg.evaluate
    def c(s): ev(f"document.querySelector('{s}').click()"); pg.wait_for_timeout(400)
    txt=lambda s: ev(f"(document.querySelector('{s}')?.innerText||'').replace(/\\n+/g,' | ')")
    ev("vaiTab('studio');aggiornaStudio()"); pg.wait_for_timeout(300)
    c('[data-ass-mappa]'); pg.wait_for_timeout(2000)
    ev("Mappa._tocco(41.0311, 14.2953)"); pg.wait_for_timeout(1200)
    print("tasti del punto:", ev("[...document.querySelectorAll('#mp-info .pop-btn')].map(x=>x.innerText.trim()).join(' | ')"))
    # confinanti e capacità
    c('[data-mp=confini]'); pg.wait_for_timeout(500); print("confinanti:", txt('#mp-info small')[:120])
    ev("document.querySelector('#mp-if').value='1,5'"); c('[data-mp=capacita]'); print("capacità:", txt('#mp-cap')[:200])
    pg.screenshot(path="/tmp/confinanti.png")
    c('[data-mp=indietro-punto]'); pg.wait_for_timeout(800)
    # sole
    c('[data-mp=sole]'); pg.wait_for_timeout(1200); print("sole:", txt('#mp-info small')[:160], "| barre mesi:", ev("document.querySelectorAll('.mp-mesi span').length"), "| dal ponte:", any("re.jrc" in v for v in viste))
    c('[data-mp=chiudi-info]')
    # profilo
    c('[data-mp=misura].chip'); ev("Mappa._tocco(41.0300, 14.2940)"); pg.wait_for_timeout(300); ev("Mappa._tocco(41.0320, 14.2970)"); pg.wait_for_timeout(500)
    c('[data-mp=profilo]'); pg.wait_for_timeout(1200); print("profilo:", ev("!!document.querySelector('#mp-prof svg')"), txt('#mp-prof small')[:140])
    pg.screenshot(path="/tmp/profilo.png")
    c('[data-mp=misura].chip')
    # giro
    c('[data-mp=giro]'); pg.wait_for_timeout(800); print("giro:", txt('.mp-giro')[:120])
    c('[data-mp=giro-vai]'); print("Google Maps:", (ev("window.__aperto")or"")[:160])
    print("larghezza ok:", ev("document.documentElement.scrollWidth<=412"))
    print("errori:",errs); b.close()
