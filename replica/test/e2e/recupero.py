# case accessibili per il geometra: notizia tolta da Da imparare, novità nel prompt, strumento recuperare o costruire, censimento immobili inutilizzati
import json
from playwright.sync_api import sync_playwright
sysp=[]
def route(r):
    if r.request.method=="GET": return r.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]}]})
    if "tts" in r.request.url: return r.fulfill(status=429,json={"error":{"message":"q"}})
    body=json.loads(r.request.post_data); sysp.append(body["systemInstruction"]["parts"][0]["text"])
    return r.fulfill(json={"candidates":[{"content":{"parts":[{"text":"Facciamo i conti sull'ex scuola.\nCALCOLO: recupero | sup=1200; mqa=75; crec=1100; cnew=1800; area=300000; canone=6; gest=25\nDOCUMENTO: censsfitti"}]}}]})
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.route("https://generativelanguage.googleapis.com/**",route)
    ctx.add_init_script("if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_ingresso',JSON.stringify('chiedi'));localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_voce','false');localStorage.setItem('ass_scaletta','false');localStorage.setItem('ass_ultimo_backup',Date.now())}")
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500); ev=pg.evaluate
    ev("state.news=[{id:'nca',titolo:'Ue, al via la piattaforma di investimenti per le case accessibili',prof:['geometra'],pubblicata:new Date().toISOString(),nicchia:'edilizia'}]")
    ev("localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));vaiTab('studio'); window.aggiornaStudio()"); pg.wait_for_timeout(300)
    def c(s): ev(f"document.querySelector('{s}').click()"); pg.wait_for_timeout(350)
    c('[data-ass-acc]'); print("notizia ancora in Da imparare:", "case accessibili" in ev("document.body.innerText"))
    c('[data-ass-fig="geometra"]'); c('[data-ass-nuovap]'); pg.fill("#ass-tit","Comune – ex scuola da recuperare"); c('[data-ass-crea]')
    pg.fill("#ass-in","Il Comune vuole trasformare l'ex scuola vuota in case a canone accessibile: conviene?"); ev("document.querySelector('#ass-in').dispatchEvent(new Event('input',{bubbles:true}))"); ev("document.querySelector('[data-ass-wa=ass-in]').click()"); pg.wait_for_timeout(1500)
    si=sysp[-1]; print("novità nel prompt:", "Per il GEOMETRA la piattaforma UE" in si, "| strumento:", "Recuperare o costruire?" in si, "| modello:", "censsfitti" in si)
    print("scheda:", ev("(document.querySelector('.ass-calcres')||{innerText:'-'}).innerText.replace(/\\n/g,' | ').slice(0,560)"))
    print("proposta documento:", ev("!!document.querySelector('[data-ass-req]')"))
    c('[data-ptab=modelli]'); c('[data-ass-mod="censsfitti"]')
    print("guida:", ev("!!document.querySelector('.ass-guida')"), "| campi:", ev("document.querySelectorAll('.ass-campo').length"), "| larghezza ok:", ev("document.documentElement.scrollWidth<=412"))
    print("errori:",errs); b.close()
