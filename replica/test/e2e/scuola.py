import json
from playwright.sync_api import sync_playwright
sysp=[]
def route(r):
    if r.request.method=="GET": return r.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]}]})
    if "tts" in r.request.url: return r.fulfill(status=429,json={"error":{"message":"q"}})
    body=json.loads(r.request.post_data); sysp.append(body["systemInstruction"]["parts"][0]["text"])
    return r.fulfill(json={"candidates":[{"content":{"parts":[{"text":"Ecco i conti.\nCALCOLO: scuolaed | anno=1972; zona=2; agib=Non so; cpi=No; sism=Non so; lav=In corso; ritardo=Sì; inviata=20/10/2026"}]}}]})
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.route("https://generativelanguage.googleapis.com/**",route)
    ctx.add_init_script("if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_voce','false');localStorage.setItem('ass_scaletta','false');localStorage.setItem('ass_ultimo_backup',Date.now())}")
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500)
    pg.evaluate("localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));vaiTab('studio'); window.aggiornaStudio()"); pg.wait_for_timeout(300)
    print("da imparare:",pg.evaluate("[...document.querySelectorAll('[data-ass-impara]')].map(e=>e.innerText).join(' / ').toLowerCase().includes('edilizia in un clic')"))
    def c(s): pg.evaluate(f"document.querySelector('{s}').click()"); pg.wait_for_timeout(350)
    c('[data-ass-fig="privacy"]'); c('[data-ass-nuovap]'); pg.fill("#ass-tit","Scuola media Rossi"); c('[data-ass-crea]')
    pg.fill("#ass-in","I genitori vogliono sapere se la scuola media è sicura e a che punto sono i lavori"); pg.evaluate("document.querySelector('#ass-in').dispatchEvent(new Event('input',{bubbles:true}))"); pg.evaluate("(document.querySelector('[data-ass-invia]')||document.querySelector('[data-ass-wa=ass-in]')).click()"); pg.wait_for_timeout(1500)
    print("novità nel prompt:", any("Edilizia in un clic" in x for x in sysp), "| strumento nel prompt:", any("Edificio scolastico: cosa controllare" in x for x in sysp), "| modello nel prompt:", any("Richiesta di accesso civico sull" in x for x in sysp))
    print("scheda:", pg.evaluate("(document.querySelector('.ass-calcres')||{innerText:'-'}).innerText.replace(/\\n/g,' | ').slice(0,300)"))
    c('[data-ptab=modelli]'); c('[data-ass-mod="scuolaacc"]')
    print("guida:",pg.evaluate("!!document.querySelector('.ass-guida')"), "campi:", pg.evaluate("document.querySelectorAll('[data-mk],[data-ass-campo],.ass-campo').length"))
    pg.evaluate("window.scrollTo(0,0)"); pg.screenshot(path="/home/claude/super-agente/replica/screens/v118-scuola.png", full_page=False)
    print("errori:",errs); b.close()
