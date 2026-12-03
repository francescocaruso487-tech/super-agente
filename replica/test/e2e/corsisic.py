# corsi sicurezza (Accordo Stato-Regioni 2025) per il geometra: tema tolto da Da imparare, novità nel prompt, strumento ore e scadenze, piano della formazione
import json
from playwright.sync_api import sync_playwright
sysp=[]
def route(r):
    if r.request.method=="GET": return r.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]}]})
    if "tts" in r.request.url: return r.fulfill(status=429,json={"error":{"message":"q"}})
    body=json.loads(r.request.post_data); sysp.append(body["systemInstruction"]["parts"][0]["text"])
    return r.fulfill(json={"candidates":[{"content":{"parts":[{"text":"Vediamo il corso del titolare.\nCALCOLO: corsisic | ruolo=Preposto; rischio=Alto; cantieri=Sì; ultimo=10/03/2023; al=03/12/2026\nDOCUMENTO: corsosic"}]}}]})
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.route("https://generativelanguage.googleapis.com/**",route)
    ctx.add_init_script("if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_ingresso',JSON.stringify('chiedi'));localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_voce','false');localStorage.setItem('ass_scaletta','false');localStorage.setItem('ass_ultimo_backup',Date.now())}")
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500); ev=pg.evaluate
    ev("state.news=[{id:'nca',titolo:'Corso datore di lavoro: Sicurezza sul lavoro: aggiornamenti e nuove linee guida nei corsi formativi Nuovo accordo stato regioni 2025',prof:['geometra'],pubblicata:new Date().toISOString(),nicchia:'edilizia'}]")
    ev("localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));vaiTab('studio'); window.aggiornaStudio()"); pg.wait_for_timeout(300)
    def c(s): ev(f"document.querySelector('{s}').click()"); pg.wait_for_timeout(350)
    c('[data-ass-acc]'); print("notizia ancora in Da imparare:", "Nuovo accordo stato regioni" in ev("document.body.innerText"))
    c('[data-ass-fig="geometra"]'); c('[data-ass-nuovap]'); pg.fill("#ass-tit","Impresa edile – corsi sicurezza"); c('[data-ass-crea]')
    pg.fill("#ass-in","Il capocantiere preposto ha fatto il corso nel 2023: è in regola col nuovo accordo?"); ev("document.querySelector('#ass-in').dispatchEvent(new Event('input',{bubbles:true}))"); ev("document.querySelector('[data-ass-wa=ass-in]').click()"); pg.wait_for_timeout(1500)
    si=sysp[-1]; print("novità nel prompt:", "CORSI DI SICUREZZA, nuovo Accordo" in si, "| strumento:", "Corsi sicurezza: ore" in si, "| modello:", "corsosic" in si)
    print("scheda:", ev("(document.querySelector('.ass-calcres')||{innerText:'-'}).innerText.replace(/\\n/g,' | ').slice(0,560)"))
    print("proposta documento:", ev("!!document.querySelector('[data-ass-req]')"))
    c('[data-ptab=modelli]'); c('[data-ass-mod="corsosic"]')
    print("guida:", ev("!!document.querySelector('.ass-guida')"), "| campi:", ev("document.querySelectorAll('.ass-campo').length"), "| larghezza ok:", ev("document.documentElement.scrollWidth<=412"))
    print("errori:",errs); b.close()
