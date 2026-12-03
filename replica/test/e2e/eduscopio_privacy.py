# Eduscopio per Privacy e DPO: tema tolto da Da imparare, novità nel prompt, strumento celle piccole, pacchetto privacy esiti
import json
from playwright.sync_api import sync_playwright
sysp=[]
def route(r):
    if r.request.method=="GET": return r.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]}]})
    if "tts" in r.request.url: return r.fulfill(status=429,json={"error":{"message":"q"}})
    body=json.loads(r.request.post_data); sysp.append(body["systemInstruction"]["parts"][0]["text"])
    return r.fulfill(json={"candidates":[{"content":{"parts":[{"text":"Controlliamo i numeri prima di pubblicarli.\nCALCOLO: celle | righe=Scientifico: 48; Classico: 22; Linguistico: 4; Scienze umane: 11; soglia=5; delicati=No; sito=Sito o social\nDOCUMENTO: esitiprivacy"}]}}]})
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.route("https://generativelanguage.googleapis.com/**",route)
    ctx.add_init_script("if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_ingresso',JSON.stringify('chiedi'));localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_voce','false');localStorage.setItem('ass_scaletta','false');localStorage.setItem('ass_ultimo_backup',Date.now())}")
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500); ev=pg.evaluate
    ev("state.news=[{id:'nca',titolo:'Eduscopio 2026: online il portale aggiornato, ecco le scuole migliori d’Italia',prof:['privacy'],pubblicata:new Date().toISOString(),nicchia:'edilizia'}]")
    ev("localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));vaiTab('studio'); window.aggiornaStudio()"); pg.wait_for_timeout(300)
    def c(s): ev(f"document.querySelector('{s}').click()"); pg.wait_for_timeout(350)
    c('[data-ass-acc]'); print("notizia ancora in Da imparare:", "Eduscopio 2026" in ev("document.body.innerText"))
    c('[data-ass-fig="privacy"]'); c('[data-ass-nuovap]'); pg.fill("#ass-tit","Liceo – orientamento"); c('[data-ass-crea]')
    pg.fill("#ass-in","Il liceo vuole mettere sul sito i risultati Eduscopio e un questionario agli ex studenti per indirizzo: si può?"); ev("document.querySelector('#ass-in').dispatchEvent(new Event('input',{bubbles:true}))"); ev("document.querySelector('[data-ass-wa=ass-in]').click()"); pg.wait_for_timeout(1500)
    si=sysp[-1]; print("novità nel prompt:", "SCUOLE, EDUSCOPIO E PRIVACY" in si, "| strumento:", "Dati aggregati: si possono" in si, "| modello:", "esitiprivacy" in si)
    print("scheda:", ev("(document.querySelector('.ass-calcres')||{innerText:'-'}).innerText.replace(/\\n/g,' | ').slice(0,560)"))
    print("proposta documento:", ev("!!document.querySelector('[data-ass-req]')"))
    c('[data-ptab=modelli]'); c('[data-ass-mod="esitiprivacy"]')
    print("guida:", ev("!!document.querySelector('.ass-guida')"), "| campi:", ev("document.querySelectorAll('.ass-campo').length"), "| larghezza ok:", ev("document.documentElement.scrollWidth<=412"))
    print("errori:",errs); b.close()
