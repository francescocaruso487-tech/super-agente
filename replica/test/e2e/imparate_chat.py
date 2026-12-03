# una competenza già imparata (es. QGIS) segnalata in chat non resta e non torna in "Da imparare"
import json
from playwright.sync_api import sync_playwright
def route(r):
    if r.request.method=="GET": return r.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]}]})
    if "tts" in r.request.url: return r.fulfill(status=429,json={"error":{"message":"q"}})
    return r.fulfill(json={"candidates":[{"content":{"parts":[{"text":"Usa i portali.\nNUOVA COMPETENZA: QGIS | georeferenziazione dei vincoli\nNUOVA COMPETENZA: Portale XYZ regionale | nuove istanze"}]}}]})
INIT="if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_voce','false');localStorage.setItem('ass_scaletta','false');localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));localStorage.setItem('ass_imparare',JSON.stringify([{id:'q1',fig:'architetto',t:'QGIS',m:'Analisi rapida e georeferenziazione dei vincoli',da:'chat'}]))}"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.route("https://generativelanguage.googleapis.com/**",route); ctx.add_init_script(INIT)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500); ev=pg.evaluate
    ev("state.news=[];vaiTab('studio');aggiornaStudio()"); pg.wait_for_timeout(300)
    def c(s): ev(f"document.querySelector('{s}').click()"); pg.wait_for_timeout(400)
    c('[data-ass-acc]'); print("QGIS in Da imparare:", "QGIS" in ev("document.body.innerText"))
    c('[data-ass-fig="architetto"]'); c('[data-ass-nuovap]'); pg.fill("#ass-tit","Prova"); c('[data-ass-crea]')
    pg.fill("#ass-in","Come verifico i vincoli?"); ev("document.querySelector('#ass-in').dispatchEvent(new Event('input',{bubbles:true}))"); c('[data-ass-wa=ass-in]'); pg.wait_for_timeout(1500)
    print("salvate:", [x["t"] for x in json.loads(ev("localStorage.getItem('ass_imparare')"))])
    print("errori:", errs); b.close()
