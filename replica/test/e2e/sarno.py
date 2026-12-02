import json
from playwright.sync_api import sync_playwright
sysp=[]
def route(r):
    if r.request.method=="GET": return r.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]}]})
    if "tts" in r.request.url: return r.fulfill(status=429,json={"error":{"message":"q"}})
    body=json.loads(r.request.post_data); sysp.append(body["systemInstruction"]["parts"][0]["text"])
    return r.fulfill(json={"candidates":[{"content":{"parts":[{"text":"Segnala a Comune e ARPAC.\nCALCOLO: segnaamb | cosa=Scarico o tubo che sversa; dove=Fiume o canale; ora=Sì, in corso; pers=No"}]}}]})
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.route("https://generativelanguage.googleapis.com/**",route)
    ctx.add_init_script("if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_voce','false');localStorage.setItem('ass_scaletta','false');localStorage.setItem('ass_ultimo_backup',Date.now())}")
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500)
    pg.evaluate("localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));vaiTab('studio'); window.aggiornaStudio()"); pg.wait_for_timeout(300)
    print("da imparare:",pg.evaluate("[...document.querySelectorAll('[data-ass-impara]')].map(e=>e.innerText).join(' / ').includes('Sarno')"))
    def c(s): pg.evaluate(f"document.querySelector('{s}').click()"); pg.wait_for_timeout(350)
    c('[data-ass-fig="ambiente"]'); c('[data-ass-nuovap]'); pg.fill("#ass-tit","Scarico nel Sarno"); c('[data-ass-crea]')
    pg.fill("#ass-in","Ho visto uno scarico nel Sarno, cosa faccio?"); pg.evaluate("document.querySelector('#ass-in').dispatchEvent(new Event('input',{bubbles:true}))"); pg.evaluate("(document.querySelector('[data-ass-invia]')||document.querySelector('[data-ass-wa=ass-in]')).click()"); pg.wait_for_timeout(1500)
    print("novità nel prompt:", any("Occhi sul Sarno" in x for x in sysp), "| strumento nel prompt:", any("segnaamb" in x for x in sysp), "| modello nel prompt:", any("segnalaz" in x for x in sysp))
    print("scheda:", pg.evaluate("(document.querySelector('.ass-calcres')||{innerText:'-'}).innerText.replace(/\\n/g,' | ').slice(0,300)"))
    c('[data-ptab=modelli]'); c('[data-ass-mod="segnalaz"]')
    print("guida:",pg.evaluate("!!document.querySelector('.ass-guida')"), "campi:", pg.evaluate("document.querySelectorAll('[data-mk],[data-ass-campo],.ass-campo').length"))
    pg.evaluate("window.scrollTo(0,0)"); pg.screenshot(path="/home/claude/super-agente/replica/screens/v113-segnalazione-sarno.png", full_page=False)
    print("errori:",errs); b.close()
