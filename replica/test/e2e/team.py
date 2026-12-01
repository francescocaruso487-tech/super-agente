import json
from playwright.sync_api import sync_playwright
calls=[]
def route(r):
    if r.request.method=="GET": return r.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]}]})
    if "tts" in r.request.url: return r.fulfill(status=429,json={"error":{"message":"q"}})
    body=json.loads(r.request.post_data); sysmsg=body["systemInstruction"]["parts"][0]["text"]; q=body["contents"][-1]["parts"][-1]["text"]
    chi=sysmsg.split('Sei il professionista "')[1].split('"')[0] if 'Sei il professionista "' in sysmsg else "?"
    calls.append(chi)
    if "QUADRO FINALE" in q: t="Oggi: UniLav e visita. Domani: formazione ponteggi.\nCOMPITO: lavoro | Inviare UniLav | stasera\nCOMPITO: medico | Visita preventiva | domattina"
    elif len(calls)==1: t="Si può fare, ma servono tre passaggi.\nCOINVOLGI: lavoro | Possiamo assumerlo con UniLav entro stasera?\nCOINVOLGI: medico | Serve la visita preventiva prima di salire sul ponteggio?\nCOINVOLGI: sicurezza | Quale formazione serve per lavorare su ponteggio?"
    else: t=f"Risposta di {chi}."
    return r.fulfill(json={"candidates":[{"content":{"parts":[{"text":t}]}}]})
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.route("https://generativelanguage.googleapis.com/**",route)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500)
    pg.evaluate("vaiTab('studio'); window.aggiornaStudio()"); pg.wait_for_timeout(300)
    pg.fill("#ass-key","AQ.Ab8RN6"+"x"*40); pg.evaluate("document.querySelector('[data-ass-salva]').click()"); pg.wait_for_timeout(300)
    print("aree:",pg.evaluate("[...document.querySelectorAll('.ass-area-t')].map(e=>e.innerText.replace('\\n',' '))"))
    pg.fill("#ass-acc-in","Devo assumere un operaio entro stasera per mandarlo domattina in cantiere su un ponteggio")
    pg.evaluate("document.querySelector('[data-ass-entra]').click()"); pg.wait_for_timeout(9000)
    print("chiamate:",calls)
    print(pg.evaluate("[...document.querySelectorAll('.ass-chi')].map(e=>e.innerText)"))
    pg.evaluate("document.querySelector('[data-ptab=compiti]').click()"); pg.wait_for_timeout(400)
    print("compiti:",pg.evaluate("document.querySelector('#studio-box').innerText.match(/Inviare UniLav|Visita preventiva/g)"))
    print("errori:",errs); b.close()
