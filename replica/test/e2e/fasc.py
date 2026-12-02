import json
from playwright.sync_api import sync_playwright
def route(r):
    if r.request.method=="GET": return r.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]}]})
    if "tts" in r.request.url: return r.fulfill(status=429,json={"error":{"message":"q"}})
    return r.fulfill(json={"candidates":[{"content":{"parts":[{"text":"Va bene, procediamo."}]}}]})
INIT="localStorage.setItem('ass_auto','false');localStorage.setItem('ass_voce','false');localStorage.setItem('ass_scaletta','false');"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.route("https://generativelanguage.googleapis.com/**",route); ctx.add_init_script(INIT)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(2000)
    print("gare in home:", "Gare in scadenza" in pg.evaluate("(document.querySelector('.riepilogo')||{innerText:''}).innerText"))
    pg.evaluate("localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));vaiTab('studio'); window.aggiornaStudio()"); pg.wait_for_timeout(300)
    def entra(t):
        pg.evaluate("(()=>{const b=[...document.querySelectorAll('button')].find(b=>b.innerText.includes('← Studio'));if(b)b.click()})()"); pg.wait_for_timeout(300); pg.evaluate("document.querySelector('[data-ass-acc]').click()"); pg.wait_for_timeout(300)
        pg.fill("#ass-acc-in",t); pg.evaluate("document.querySelector('[data-ass-wa=ass-acc-in]').click()"); pg.wait_for_timeout(1500)
        print(">",t[:60]); print("  aperta:",pg.evaluate("document.querySelector('.ass-ph b, .ass-ph') && document.querySelector('.ass-ph').innerText.slice(0,80)"), "|", pg.evaluate("[...document.querySelectorAll('.ass-verb')].map(e=>e.innerText.slice(0,80))"))
    entra("Buongiorno, sono Mario Rossi, devo fare un nuovo cortile con l'immissione in fognatura")
    entra("Sono di nuovo Mario Rossi, per il cortile devo cambiare la recinzione")
    entra("Sono Mario Rossi, devo fare la successione di mio padre")
    print("clienti:",pg.evaluate("JSON.parse(localStorage.getItem('ass_clienti')).map(c=>c.nome)"))
    print("pratiche:",pg.evaluate("JSON.parse(localStorage.getItem('ass_pratiche')).map(p=>p.titolo+' ['+p.fig+']')"))
    pg.evaluate("vaiTab('altro')"); pg.wait_for_timeout(300); pg.screenshot(path="/tmp/altro.png")
    print("errori:",errs); b.close()
