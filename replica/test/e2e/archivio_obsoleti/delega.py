import json
from playwright.sync_api import sync_playwright
sysp=[]
def route(r):
    if r.request.method=="GET": return r.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]}]})
    body=json.loads(r.request.post_data); sysp.append(body["systemInstruction"]["parts"][0]["text"])
    return r.fulfill(json={"candidates":[{"content":{"parts":[{"text":"Il legale rappresentante deve conferire la delega sul portale CDS con SPID."}]}}]})
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.route("https://generativelanguage.googleapis.com/**",route)
    ctx.add_init_script("localStorage.setItem('ass_auto','false');localStorage.setItem('ass_scaletta','false')")
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500)
    pg.evaluate("localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));vaiTab('studio'); window.aggiornaStudio()"); pg.wait_for_timeout(300)
    print("da imparare:",pg.evaluate("(document.querySelector('[data-ass-impara]')||{innerText:'nessuna'}).innerText"))
    def c(s): pg.evaluate(f"document.querySelector('{s}').click()"); pg.wait_for_timeout(350)
    c('[data-ass-fig="ingegnere"]'); c('[data-ass-nuovap]'); pg.fill("#ass-tit","Delega GSE"); c('[data-ass-crea]')
    pg.fill("#ass-in","Come faccio a firmare io la richiesta sul portale CDS del GSE per il cliente?"); c('[data-ass-invia]'); pg.wait_for_timeout(1500)
    print("novità nel prompt:", any("NOVITÀ OPERATIVE" in x and "portale CDS" in x for x in sysp))
    c('[data-ptab=modelli]'); c('[data-ass-mod="deleghe"]')
    print("guida:",pg.evaluate("!!document.querySelector('.ass-guida[open]')"), pg.evaluate("document.querySelectorAll('[data-ass-q]').length"))
    pg.evaluate("window.scrollTo(0,0)"); pg.screenshot(path="/home/claude/super-agente/replica/screens/v98-deleghe.png", full_page=True)
    print("errori:",errs); b.close()
