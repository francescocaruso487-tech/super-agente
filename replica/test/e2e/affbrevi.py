# affitti brevi: novità nel prompt del commercialista, calcolatore via CALCOLO, modello locbrevi con guida, notizia tolta da "Da imparare"
import json
from playwright.sync_api import sync_playwright
sysp=[]
def route(r):
    if r.request.method=="GET": return r.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]}]})
    if "tts" in r.request.url: return r.fulfill(status=429,json={"error":{"message":"q"}})
    body=json.loads(r.request.post_data); sysp.append(body["systemInstruction"]["parts"][0]["text"])
    return r.fulfill(json={"candidates":[{"content":{"parts":[{"text":"Ecco i conti per i due appartamenti.\nCALCOLO: affbrevi | unita=2; inc1=12000; inc2=8000; port=100; mq=90; piani=1; gas=Sì\nDOCUMENTO: locbrevi"}]}}]})
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.route("https://generativelanguage.googleapis.com/**",route)
    ctx.add_init_script("if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_ingresso',JSON.stringify('chiedi'));localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_voce','false');localStorage.setItem('ass_scaletta','false');localStorage.setItem('ass_ultimo_backup',Date.now())}")
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500); ev=pg.evaluate
    ev("state.news=[{id:'nab',titolo:'Affitti brevi e turistici: la nuova modulistica nazionale tra semplificazione amministrativa e obblighi dichiarativi',prof:['commercialista'],pubblicata:new Date().toISOString(),nicchia:'edilizia'}]")
    ev("localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));vaiTab('studio'); window.aggiornaStudio()"); pg.wait_for_timeout(300)
    def c(s): ev(f"document.querySelector('{s}').click()"); pg.wait_for_timeout(350)
    c('[data-ass-acc]'); print("notizia ancora in Da imparare:", "modulistica nazionale" in ev("document.body.innerText"))
    c('[data-ass-fig="commercialista"]'); c('[data-ass-nuovap]'); pg.fill("#ass-tit","Rossi – affitti brevi"); c('[data-ass-crea]')
    pg.fill("#ass-in","Ho due appartamenti su Airbnb: cosa cambia col nuovo modulo e quanto pago?"); ev("document.querySelector('#ass-in').dispatchEvent(new Event('input',{bubbles:true}))"); ev("document.querySelector('[data-ass-wa=ass-in]').click()"); pg.wait_for_timeout(1500)
    si=sysp[-1]; print("novità nel prompt:", "122/CU" in si, "| strumento:", "Affitti brevi: regime, tasse e sicurezza" in si, "| modello:", "locbrevi" in si)
    print("scheda:", ev("(document.querySelector('.ass-calcres')||{innerText:'-'}).innerText.replace(/\\n/g,' | ').slice(0,420)"))
    print("proposta documento:", ev("!!document.querySelector('[data-ass-req]')"))
    c('[data-ptab=modelli]'); c('[data-ass-mod="locbrevi"]')
    print("guida:", ev("!!document.querySelector('.ass-guida')"), "| campi:", ev("document.querySelectorAll('.ass-campo').length"), "| larghezza ok:", ev("document.documentElement.scrollWidth<=412"))
    # tre unità → impresa, calcolo diretto
    print("3 unità:", ev("window.CALCOLI.CALC.find(x=>x.id==='affbrevi').calc({unita:'3 o più',inc1:'1',inc2:'1',port:'100',mq:'450',piani:'2',gas:'No'}).replace(/<[^>]+>/g,' ').replace(/\\s+/g,' ').slice(0,200)"))
    print("estintori 450 mq 2 piani:", ev("/per piano\\)\\s*3/.test(window.CALCOLI.CALC.find(x=>x.id==='affbrevi').calc({unita:'1',inc1:'1000',inc2:'0',port:'0',mq:'450',piani:'2',gas:'No'}).replace(/<[^>]+>/g,' '))"))
    pg.screenshot(path="/home/claude/super-agente/replica/screens/v129-affitti-brevi.png")
    print("errori:",errs); b.close()
