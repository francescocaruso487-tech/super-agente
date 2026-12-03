# 🗂️ ufficio autonomo: dopo lo scambio il capo ufficio assegna le bozze e ognuno le prepara da solo
import json
from playwright.sync_api import sync_playwright
log=[]
def route(r):
    if r.request.method=="GET": return r.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]}]})
    if "tts" in r.request.url: return r.fulfill(status=429,json={"error":{"message":"q"}})
    body=json.loads(r.request.post_data); sysmsg=body["systemInstruction"]["parts"][0]["text"]; q=body["contents"][-1]["parts"][-1]["text"]
    chi=sysmsg.split('Sei il professionista "')[1].split('"')[0] if 'Sei il professionista "' in sysmsg else "?"
    if "capo ufficio" in sysmsg: log.append("CAPO"); txt="geometra | vincoliqgis | serve sapere i vincoli del terreno"
    elif "LAVORO AUTONOMO" in q or "LAVORO AUTONOMO" in sysmsg: log.append("BOZZA "+chi); txt="RELAZIONE DI VERIFICA VINCOLI\nBozza...\nMi manca:\n- visura"
    else: log.append("RISP "+chi); txt="Va bene, procediamo."
    return r.fulfill(json={"candidates":[{"content":{"parts":[{"text":txt}]}}]})
INIT="if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_voce','false');localStorage.setItem('ass_scaletta','false');localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('ass_avvisi',JSON.stringify('no'));localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)))}"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.route("https://generativelanguage.googleapis.com/**",route); ctx.route("https://nominatim.openstreetmap.org/**",lambda r:r.fulfill(json=[])); ctx.add_init_script(INIT)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500); ev=pg.evaluate
    ev("state.news=[];vaiTab('studio');aggiornaStudio()"); pg.wait_for_timeout(300)
    def cl(s): ev(f"document.querySelector('{s}').click()"); pg.wait_for_timeout(400)
    cl('[data-ass-fig="geometra"]'); cl('[data-ass-nuovap]'); pg.fill("#ass-tit","Terreno"); cl('[data-ass-crea]')
    pg.fill("#ass-in","Voglio comprare un terreno per costruire, controlliamo i vincoli"); ev("document.querySelector('#ass-in').dispatchEvent(new Event('input',{bubbles:true}))"); cl('[data-ass-wa=ass-in]'); pg.wait_for_timeout(10000)
    print("chiamate:", log)
    print("chat:", ev("[...document.querySelectorAll('.ass-a')].map(e=>e.innerText.replace(/\\n/g,' ').slice(0,90))"))
    print("documento:", ev("JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k=>k.startsWith('ass_p_')))).filter(m=>m.doc).map(m=>m.mid+':'+m.st)"))
    print("errori:", errs); b.close()
