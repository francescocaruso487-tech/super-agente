import json
from playwright.sync_api import sync_playwright
calls=[]
def route(r):
    if r.request.method=="GET": return r.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]}]})
    if "tts" in r.request.url: return r.fulfill(status=429,json={"error":{"message":"q"}})
    body=json.loads(r.request.post_data); sysmsg=body["systemInstruction"]["parts"][0]["text"]; q=body["contents"][-1]["parts"][-1]["text"]
    if "Sei la REGIA" in sysmsg:
        calls.append("REGIA"); t='```json\n{"subito":[{"id":"caf","domanda":"Serve la dichiarazione di successione e quali imposte?"},{"id":"geometra","domanda":"Le planimetrie sono conformi per la voltura?"}],"dopo":[{"id":"notaio","quando":"se gli eredi vogliono vendere la casa"}],"opportunita":"Agevolazione prima casa per l erede: imposte fisse"}\n```'
    else:
        chi=sysmsg.split('Sei il professionista "')[1].split('"')[0] if 'Sei il professionista "' in sysmsg else "?"
        calls.append(chi)
        t="Quadro: oggi raccogli i documenti.\nCOMPITO: caf | Preparare la successione | entro 12 mesi" if "QUADRO FINALE" in q else f"Risposta di {chi}."
    return r.fulfill(json={"candidates":[{"content":{"parts":[{"text":t}]}}]})
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.route("https://generativelanguage.googleapis.com/**",route)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500)
    pg.evaluate("vaiTab('studio'); window.aggiornaStudio()"); pg.wait_for_timeout(300)
    pg.fill("#ass-key","AQ.Ab8RN6"+"x"*40); pg.evaluate("document.querySelector('[data-ass-salva]').click()"); pg.wait_for_timeout(300)
    pg.fill("#ass-acc-in","È morto mio zio e ha lasciato una casa a me e a mio fratello: cosa dobbiamo fare per la successione?")
    pg.evaluate("document.querySelector('[data-ass-entra]').click()"); pg.wait_for_timeout(9000)
    print("chiamate:",calls)
    print(pg.evaluate("[...document.querySelectorAll('.ass-chi')].map(e=>e.innerText)"))
    print("opp:",pg.evaluate("[...document.querySelectorAll('.ass-opp')].map(e=>e.innerText)"))
    print("bussa:",pg.evaluate("[...document.querySelectorAll('.ass-bussa b')].map(e=>e.innerText)"))
    pg.screenshot(path="/home/claude/super-agente/replica/screens/v96-regia.png")
    print("errori:",errs); b.close()
