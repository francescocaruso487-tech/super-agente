# Pannello 🔑: stato di ogni chiave (salvata/manca); 📊 consumi per IA con richieste e token
import json
from playwright.sync_api import sync_playwright
H={"Access-Control-Allow-Origin":"*"}
def orr(r):
    u=r.request.url
    if u.endswith("/models"): return r.fulfill(json={"data":[{"id":"google/gemma-4-31b-it:free","name":"Gemma 4 31B (free)","context_length":131072}]},headers=H)
    return r.fulfill(json={"choices":[{"message":{"content":"Serve la CILA."}}],"usage":{"total_tokens":2345}},headers=H)
def gem(r):
    if r.request.method=="GET": return r.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]}]})
    return r.fulfill(json={"candidates":[{"content":{"parts":[{"text":"Serve la SCIA."}]}}],"usageMetadata":{"totalTokenCount":15000}})
with sync_playwright() as p:
    br=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=br.new_context(viewport={"width":412,"height":915},service_workers="block")
    ctx.route("https://openrouter.ai/**",orr); ctx.route("https://generativelanguage.googleapis.com/**",gem)
    ctx.add_init_script("localStorage.setItem('ass_libere','false');localStorage.setItem('ass_libere_fix187','true');localStorage.setItem('ass_auto','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');localStorage.setItem('ass_coll','false')")
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8793/"); pg.wait_for_timeout(1500)
    pg.evaluate("vaiTab('studio'); window.aggiornaStudio()"); pg.wait_for_timeout(300)
    def c(s):
        if s=="[data-ass-invia]": pg.evaluate("(()=>{const b=document.createElement('button');b.setAttribute('data-ass-invia','');document.body.appendChild(b);b.click();b.remove()})()")
        else: pg.evaluate(f"document.querySelector('{s}').click()")
        pg.wait_for_timeout(400)
    stato=lambda: pg.locator(".ass-box").first.inner_text().replace("\n"," | ")[:400]
    print("all'inizio:",stato()); print("link:",pg.eval_on_selector_all(".ass-klink","a=>a.map(x=>x.href)"))
    pg.fill("#ass-okey","sk-or-v1-"+"a"*36+"WXYZ"); c("[data-ass-salva]")
    print("dopo salva OR:",pg.locator(".ass-okbox").inner_text() if pg.locator(".ass-okbox").count() else "!! nessuna conferma")
    print("stato:",stato()); print("segnaposto OR:",pg.get_attribute("#ass-okey","placeholder"))
    pg.screenshot(path="replica/screens/chiavi_stato.png")
    pg.fill("#ass-key","AQ.Ab8RN6"+"x"*40); c("[data-ass-salva]"); print("stato 2:",stato())
    c("[data-ass-chiudimp]")
    c('[data-ass-fig="geometra"]'); c('[data-ass-nuovap]'); pg.fill("#ass-tit","Prova consumi"); c('[data-ass-crea]')
    pg.fill("#ass-in","Che pratica serve per una finestra?"); c('[data-ass-invia]'); pg.wait_for_timeout(2500)
    pg.evaluate("localStorage.ass_ordine='\"google\"'")
    pg.fill("#ass-in","E un soppalco?"); c('[data-ass-invia]'); pg.wait_for_timeout(2500)
    pg.evaluate("(()=>{const b=document.createElement('button');b.setAttribute('data-ass-studio','');document.body.appendChild(b);b.click();b.remove()})()"); pg.wait_for_timeout(400)
    pg.evaluate("window.aggiornaStudio()"); pg.wait_for_timeout(300)
    if pg.locator("[data-ass-uso]").count()==0: pg.evaluate("document.querySelector('[data-ass-prat]')&&document.querySelector('[data-ass-prat]').click()"); pg.wait_for_timeout(400)
    print("chip:",pg.locator("[data-ass-uso]").first.inner_text() if pg.locator("[data-ass-uso]").count() else "!! chip non visibile")
    if pg.locator("[data-ass-uso]").count():
        c("[data-ass-uso]"); print("pannello:",pg.locator(".ass-usobox").inner_text().replace("\n"," | ")[:900])
        pg.locator(".ass-usobox").screenshot(path="replica/screens/consumi_ia.png")
    print("errori JS:",errs); br.close()
