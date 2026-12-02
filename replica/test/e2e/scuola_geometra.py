# edilizia scolastica per il geometra: notizia "Valditara presenta il nuovo portale" tolta da Da imparare, novità nel prompt, strumento ritardo/penali, fascicolo tecnico
import json
from playwright.sync_api import sync_playwright
sysp=[]
def route(r):
    if r.request.method=="GET": return r.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]}]})
    if "tts" in r.request.url: return r.fulfill(status=429,json={"error":{"message":"q"}})
    body=json.loads(r.request.post_data); sysp.append(body["systemInstruction"]["parts"][0]["text"])
    return r.fulfill(json={"candidates":[{"content":{"parts":[{"text":"Facciamo il punto sui tempi.\nCALCOLO: ritlav | inizio=01/03/2026; fine=31/12/2026; sal=40; importo=500000; pen=1; al=30/01/2027\nDOCUMENTO: fascscuola"}]}}]})
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.route("https://generativelanguage.googleapis.com/**",route)
    ctx.add_init_script("if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_ingresso',JSON.stringify('chiedi'));localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_voce','false');localStorage.setItem('ass_scaletta','false');localStorage.setItem('ass_ultimo_backup',Date.now())}")
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500); ev=pg.evaluate
    ev("state.news=[{id:'nsc',titolo:'Edilizia scolastica, Valditara presenta il nuovo portale',prof:['geometra'],pubblicata:new Date().toISOString(),nicchia:'edilizia'}]")
    ev("localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));vaiTab('studio'); window.aggiornaStudio()"); pg.wait_for_timeout(300)
    def c(s): ev(f"document.querySelector('{s}').click()"); pg.wait_for_timeout(350)
    c('[data-ass-acc]'); print("notizia ancora in Da imparare:", "Valditara presenta" in ev("document.body.innerText"))
    C="window.CALCOLI.CALC.find(x=>x.id==='ritlav').calc"
    print("a settembre:", ev(C+"({inizio:'01/03/2026',fine:'31/12/2026',sal:'40',importo:'500000',pen:'1',al:'30/09/2026'}).replace(/<[^>]+>/g,' ').replace(/\\s+/g,' ').slice(0,230)"))
    c('[data-ass-fig="geometra"]'); c('[data-ass-nuovap]'); pg.fill("#ass-tit","Scuola media Garibaldi"); c('[data-ass-crea]')
    pg.fill("#ass-in","Il Comune mi chiede di controllare i lavori della scuola media: sul portale risultano in corso"); ev("document.querySelector('#ass-in').dispatchEvent(new Event('input',{bubbles:true}))"); ev("document.querySelector('[data-ass-wa=ass-in]').click()"); pg.wait_for_timeout(1500)
    si=sysp[-1]; print("novità nel prompt:", "Per il TECNICO il portale" in si, "| strumento:", "Lavori pubblici in ritardo?" in si, "| modello:", "fascscuola" in si)
    print("scheda gennaio:", ev("(document.querySelector('.ass-calcres')||{innerText:'-'}).innerText.replace(/\\n/g,' | ').slice(0,420)"))
    print("proposta documento:", ev("!!document.querySelector('[data-ass-req]')"))
    c('[data-ptab=modelli]'); c('[data-ass-mod="fascscuola"]')
    print("guida:", ev("!!document.querySelector('.ass-guida')"), "| campi:", ev("document.querySelectorAll('.ass-campo').length"), "| larghezza ok:", ev("document.documentElement.scrollWidth<=412"))
    print("errori:",errs); b.close()
