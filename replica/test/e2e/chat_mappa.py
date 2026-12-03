# 📍 via e comune detti in chat → foglio e particella trovati da soli e mappa aperta lì (non sull'ultima vista)
import json
from playwright.sync_api import sync_playwright
PT={}
def nom(r):
    u=r.request.url
    if "/search" in u: return r.fulfill(json=[{"lat":str(PT["la"]),"lon":str(PT["lo"]),"display_name":"Via Carlo Pisacane, Caserta","address":{"house_number":"10"}}])
    return r.fulfill(json={"address":{"city":"Caserta"}})
def route(r):
    if r.request.method=="GET": return r.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]}]})
    if "tts" in r.request.url: return r.fulfill(status=429,json={"error":{"message":"q"}})
    return r.fulfill(json={"candidates":[{"content":{"parts":[{"text":"Va bene, vediamo il terreno."}]}}]})
INIT="if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_voce','false');localStorage.setItem('ass_scaletta','false');localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('ass_avvisi',JSON.stringify('no'));localStorage.setItem('mappa_vista',JSON.stringify([41.18,14.0,15,0]));localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)))}"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.route("https://generativelanguage.googleapis.com/**",route); ctx.route("https://nominatim.openstreetmap.org/**",nom); ctx.route("**/*.geo.agenziaentrate.gov.it/**",lambda r:r.abort()); ctx.add_init_script(INIT)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500); ev=pg.evaluate
    t="Vorrei comprare un terreno dal sito a Caserta via Carlo Pisacane numero presumo di fronte al numero 10 e un terreno abbastanza grande"
    print("indirizzo letto:", ev(f"JSON.stringify(Mappa.indirizzoNelTesto({json.dumps(t)}))"))
    c=ev("Mappa._indice('B963').then(ix=>{const p=ix.P[500];const c=p.pts.reduce((a,q)=>[a[0]+q[0]/p.pts.length,a[1]+q[1]/p.pts.length],[0,0]);return {la:c[0],lo:c[1],fo:p.fo,num:p.num}})")
    PT.update(c); print("particella attesa:", c["fo"], c["num"])
    ev("state.news=[];vaiTab('studio');aggiornaStudio()"); pg.wait_for_timeout(300)
    def cl(s): ev(f"document.querySelector('{s}').click()"); pg.wait_for_timeout(400)
    cl('[data-ass-fig="geometra"]'); cl('[data-ass-nuovap]'); pg.fill("#ass-tit","Terreno"); cl('[data-ass-crea]')
    pg.fill("#ass-in",t); ev("document.querySelector('#ass-in').dispatchEvent(new Event('input',{bubbles:true}))"); cl('[data-ass-wa=ass-in]'); pg.wait_for_timeout(3000)
    print("messaggio:", ev("[...document.querySelectorAll('.ass-a')].map(e=>e.innerText).find(x=>x.includes('📍'))||''")[:330].replace("\n"," "))
    im=json.loads(ev("JSON.stringify(JSON.parse(localStorage.getItem('ass_pratiche'))[0].imm)")); print("dati:", im)
    ev("document.querySelector('[data-ass-mappa]')?document.querySelector('[data-ass-mappa]').click():0"); pg.wait_for_timeout(2500)
    print("mappa cerca:", ev("(document.querySelector('#mp-q')||{}).value||''"), "| centro:", ev("Mappa._vista?JSON.stringify(Mappa._vista()):''"))
    print("errori:", errs); b.close()
