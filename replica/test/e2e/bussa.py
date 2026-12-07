import json
from playwright.sync_api import sync_playwright
log=[]
def route(r):
    if r.request.method=="GET": return r.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]}]})
    if "tts" in r.request.url: return r.fulfill(status=429,json={"error":{"message":"q"}})
    body=json.loads(r.request.post_data); sysmsg=body["systemInstruction"]["parts"][0]["text"]; q=body["contents"][-1]["parts"][-1]["text"]
    chi=sysmsg.split('Sei il professionista "')[1].split('"')[0] if 'Sei il professionista "' in sysmsg else "?"
    if "Conduci il COLLOQUIO" in q:
        log.append("COLL "+chi)
        t={"risposta":"Buongiorno.","modelli":[],"domande":[{"mid":"","k":"","q":"Domanda di "+chi+"?"}],"colleghi":[{"id":"notaio","motivo":"serve l'atto"}] if chi=="Assistente CAF" else []}
        txt=json.dumps(t)
    elif "QUADRO" in q: log.append("QUADRO "+chi); txt="Quadro."
    elif "Sei la REGIA" in sysmsg: log.append("REGIA"); txt=json.dumps({"subito":[{"id":"notaio","domanda":"Serve un atto?"},{"id":"geometra","domanda":"Le planimetrie sono conformi?"}],"dopo":[],"opportunita":""})
    else: log.append("RISP "+chi); txt="Risposta di "+chi
    return r.fulfill(json={"candidates":[{"content":{"parts":[{"text":txt}]}}]})
INIT="""if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_ingresso',JSON.stringify('chiedi'));localStorage.setItem('ass_voce','false');localStorage.setItem('ass_scaletta','false');localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));}"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.route("https://generativelanguage.googleapis.com/**",route); ctx.add_init_script(INIT); ctx.add_init_script("localStorage.setItem('ass_entrano','true')")  # v206: il giro automatico ora è facoltativo
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500)
    pg.evaluate("vaiTab('studio'); window.aggiornaStudio()"); pg.wait_for_timeout(300)
    def msgs(): return pg.evaluate("[...document.querySelectorAll('.ass-a')].map(e=>e.innerText.replace(/\\n/g,' ').slice(0,80))")
    def req(s): pg.evaluate(f"(()=>{{const L=[...document.querySelectorAll('[data-ass-req][data-scelta={s}]')];L[L.length-1].click()}})()"); pg.wait_for_timeout(1500)
    # 1) colloquio
    pg.fill("#ass-acc-in","Sono Mario Bianchi, devo fare la successione di mio padre"); pg.evaluate("document.querySelector('[data-ass-wa=ass-acc-in]').click()"); pg.wait_for_timeout(1500)
    pg.fill("#ass-in","risposta uno"); pg.evaluate("document.querySelector('#ass-in').dispatchEvent(new Event('input',{bubbles:true}))"); pg.evaluate("document.querySelector('[data-ass-wa=ass-in]').click()"); pg.wait_for_timeout(1200)
    print("A:",log); print(msgs()[-1])
    req("si"); print("B:",log); print(msgs()[-1])
    pg.fill("#ass-in","risposta due"); pg.evaluate("document.querySelector('#ass-in').dispatchEvent(new Event('input',{bubbles:true}))"); pg.evaluate("document.querySelector('[data-ass-wa=ass-in]').click()"); pg.wait_for_timeout(1200)
    print("C:",msgs()[-1]); req("si"); print("D:",log)
    # 2) giro in chat normale (regia)
    pg.evaluate("localStorage.setItem('ass_coll','false')")
    pg.fill("#ass-in","Posso vendere la casa ereditata?"); pg.evaluate("document.querySelector('#ass-in').dispatchEvent(new Event('input',{bubbles:true}))"); pg.evaluate("document.querySelector('[data-ass-wa=ass-in]').click()"); pg.wait_for_timeout(2000)
    print("E:",log[-3:]); print(msgs()[-1])
    req("dopo"); print("F:",msgs()[-1]); req("si"); print("G:",log[-2:], msgs()[-1]); req("si"); print("H:",log[-1])
    pg.screenshot(path="/home/claude/super-agente/replica/screens/v107-bussa.png")
    print("errori:",errs); b.close()
