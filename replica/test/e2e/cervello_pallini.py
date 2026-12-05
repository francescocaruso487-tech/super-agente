import json
from playwright.sync_api import sync_playwright
log=[]
def route(r):
    if r.request.method=="GET": return r.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]}]})
    if "tts" in r.request.url: return r.fulfill(status=429,json={"error":{"message":"q"}})
    body=json.loads(r.request.post_data); sysmsg=body["systemInstruction"]["parts"][0]["text"]; q=body["contents"][-1]["parts"][-1]["text"]
    if "GIARDINIERE" in sysmsg:
        L=json.loads(q); log.append("GIARD %d"%len(L))
        ids=[v["id"] for v in L if v["sez"]=="regola"]
        txt=json.dumps({"unisci":[{"ids":ids[:2],"sez":"regola","tit":"Prezzario dei computi","t":"Nei computi usiamo il prezzario Campania 2026."}],"superate":[],"riscrivi":[],"nota":"ok"})
    elif "Sei la REGIA" in sysmsg: txt=json.dumps({"subito":[],"dopo":[],"opportunita":""})
    else:
        log.append("CERV" if "CERVELLO DELLO STUDIO" in sysmsg else "NOCERV")
        if "prezzario Campania" in sysmsg: log.append("LEGGE_VOCE")
        txt="Ecco la risposta.\nCERVELLO: regola | Prezzario computi | Nei computi usiamo sempre il prezzario della Regione Campania 2026.\nMi dici il Comune dell'immobile?\n📌 Su cosa mi baso: norme"
    return r.fulfill(json={"candidates":[{"content":{"parts":[{"text":txt}]}}]})
PR=[{"id":"p1","titolo":"Rossi – CILA bagno","fig":"geometra","team":["geometra","ingegnere"],"stato":"aperta","agg":1,"n":0,"creata":1}]
INIT="""if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_ingresso',JSON.stringify('chiedi'));localStorage.setItem('ass_voce','false');localStorage.setItem('ass_auto','false');localStorage.setItem('ass_scaletta','false');localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));localStorage.setItem('ass_pratiche',JSON.stringify(%s));localStorage.setItem('ass_cervello',JSON.stringify([{id:'a1',sez:'regola',tit:'Prezzi',t:'Usiamo il prezzario Campania.',fig:'',d:1,agg:1}]));}""" % json.dumps(PR)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.route("https://generativelanguage.googleapis.com/**",route); ctx.add_init_script(INIT)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500)
    pg.evaluate("vaiTab('studio'); window.aggiornaStudio()"); pg.wait_for_timeout(300)
    print("tile cervello:", pg.locator("[data-ass-cerv]").count(), "| squadra:", pg.locator(".ass-stati-top").inner_text())
    pg.evaluate("document.querySelector('[data-ass-apri=p1]').click()"); pg.wait_for_timeout(300)
    pg.fill("#ass-in","Quanto costa il computo del bagno?"); pg.evaluate("document.querySelector('#ass-in').dispatchEvent(new Event('input',{bubbles:true}))"); pg.evaluate("document.querySelector('[data-ass-wa=ass-in]').click()"); pg.wait_for_timeout(1500)
    print("log:",log)
    print("ultimo msg:", pg.evaluate("[...document.querySelectorAll('.ass-a')].pop().innerText.slice(-160)"))
    print("striscia pratica:", pg.locator(".ass-stati-p").inner_text().replace("\n"," "))
    pg.screenshot(path="/home/claude/lav/pratica.png")
    pg.evaluate("document.querySelector('[data-ass-studio]').click()"); pg.wait_for_timeout(300)
    print("squadra fuori:", pg.locator(".ass-stati-top").inner_text())
    pg.screenshot(path="/home/claude/lav/studio.png")
    pg.evaluate("document.querySelector('[data-ass-cerv]').click()"); pg.wait_for_timeout(300)
    print("voci:", pg.evaluate("[...document.querySelectorAll('.ass-cvoce b')].map(e=>e.innerText)"))
    pg.evaluate("document.querySelector('[data-ass-giard]').click()"); pg.wait_for_timeout(1500)
    print("dopo giardiniere:", pg.evaluate("[...document.querySelectorAll('.ass-cvoce b')].map(e=>e.innerText)"), log[-1])
    pg.screenshot(path="/home/claude/lav/cervello.png", full_page=False)
    pg.evaluate("document.querySelector('[data-ass-csez=archivio]').click()"); pg.wait_for_timeout(200)
    print("archivio:", pg.locator(".ass-cvoce").count())
    print("errori:",errs); b.close()
