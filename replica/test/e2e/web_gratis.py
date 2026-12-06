# Gemini ultima anche con ricerca web: Tavily (poi Jina) cercano, le IA gratuite rispondono con le fonti; senza chiavi di ricerca -> Gemini con web
import json
from playwright.sync_api import sync_playwright
log=[]; H={"Access-Control-Allow-Origin":"*"}; S={"tav":200}
VJ=[{"tit":"Conto Termico 3.0","tipo":"contributo","quanto":"fino al 65%","perche":"Caldaia.","come":"GSE.","scad":"","serve":"","fonte":"GSE","link":"https://www.gse.it/","n":""}]
def orr(r):
    if r.request.url.endswith("/models"): return r.fulfill(json={"data":[{"id":"google/gemma-4-31b-it:free","context_length":131072}]},headers=H)
    b=json.loads(r.request.post_data); sysm=b["messages"][0]["content"]
    log.append(("openrouter","W1" if "[W1]" in sysm else "senza web"))
    txt=json.dumps(VJ) if "array JSON" in sysm else "Risposta gratuita con fonti [W1]."
    return r.fulfill(json={"choices":[{"message":{"content":txt}}]},headers=H)
def tav(r):
    b=json.loads(r.request.post_data); log.append(("tavily",b["query"][:60]))
    if S["tav"]!=200: return r.fulfill(status=S["tav"],json={"detail":"limit"},headers=H)
    return r.fulfill(json={"results":[{"title":"GSE - Conto Termico","url":"https://www.gse.it/ct","content":"Il Conto Termico 3.0 incentiva..."}]},headers=H)
def jina(r):
    log.append(("jina",r.request.url[:60])); return r.fulfill(json={"data":[{"title":"Agenzia Entrate","url":"https://www.agenziaentrate.gov.it/x","content":"Detrazione 50%..."}]},headers=H)
def gem(r):
    if r.request.method=="GET": return r.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]}]})
    b=json.loads(r.request.post_data); log.append(("google","+web" if b.get("tools") else ""))
    return r.fulfill(json={"candidates":[{"content":{"parts":[{"text":"Risposta Google."}]}}]})
with sync_playwright() as p:
    br=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=br.new_context(viewport={"width":412,"height":915},service_workers="block")
    ctx.route("https://openrouter.ai/**",orr); ctx.route("https://api.tavily.com/**",tav); ctx.route("https://s.jina.ai/**",jina); ctx.route("https://generativelanguage.googleapis.com/**",gem)
    ctx.route("**/data/catasto/config.json",lambda r:r.fulfill(json={}))
    ctx.add_init_script("localStorage.setItem('ass_libere','false');localStorage.setItem('ass_libere_fix187','true');localStorage.setItem('ass_auto','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_titoli_ok','true');localStorage.setItem('ass_avvisi','\"no\"')")
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8793/"); pg.wait_for_timeout(1500)
    pg.evaluate("vaiTab('studio'); window.aggiornaStudio()"); pg.wait_for_timeout(300)
    def c(s):
        if s=="[data-ass-invia]": pg.evaluate("(()=>{const b=document.createElement('button');b.setAttribute('data-ass-invia','');document.body.appendChild(b);b.click();b.remove()})()")
        else: pg.evaluate(f"document.querySelector('{s}').click()")
        pg.wait_for_timeout(500)
    pg.fill("#ass-key","AQ.Ab8RN6"+"x"*40); pg.fill("#ass-okey","sk-or-v1-"+"a"*40); c("[data-ass-salva]")
    print("stato chiavi:",[x for x in pg.locator(".ass-box").first.inner_text().split("\n") if x.strip()][-12:])
    c("[data-ass-chiudimp]")
    c('[data-ass-fig="geometra"]'); c('[data-ass-nuovap]'); pg.fill("#ass-tit","Sostituzione caldaia – Aversa"); c('[data-ass-crea]')
    pid=pg.evaluate("JSON.parse(localStorage.ass_pratiche)[0].id")
    n=len(log); pg.evaluate(f"window._vantaggi('{pid}', true)"); pg.wait_for_timeout(2500)
    print("1) vantaggi SENZA chiavi di ricerca:",log[n:])
    pg.evaluate("(()=>{const b=document.createElement('button');b.setAttribute('data-ass-studio','');document.body.appendChild(b);b.click();b.remove()})()"); pg.wait_for_timeout(400)
    c("[data-ass-imp]"); pg.fill("#ass-tkey","tvly-"+"t"*30); c("[data-ass-provaw]"); pg.wait_for_timeout(1000); print("prova ricerca:",pg.locator("#ass-provaf").inner_text())
    pg.fill("#ass-jkey","jina_"+"j"*30); c("[data-ass-salva]"); c("[data-ass-chiudimp]")
    n=len(log); pg.evaluate(f"window._vantaggi('{pid}', true)"); pg.wait_for_timeout(2500)
    print("2) vantaggi con Tavily:",log[n:],"| web:",pg.evaluate("JSON.parse(localStorage.ass_pratiche)[0].vant.web"))
    S["tav"]=432; pg.evaluate("localStorage.removeItem('ass_skip')")
    n=len(log); pg.evaluate(f"window._vantaggi('{pid}', true)"); pg.wait_for_timeout(2500)
    print("3) Tavily finita -> Jina:",log[n:])
    c(f'[data-ass-apri="{pid}"]'); c('[data-ptab="vantaggi"]'); print("scheda:",pg.locator(".ass-vant .ass-nota").first.inner_text()[:200])
    c('[data-ass-vtchat="0"]'); pg.wait_for_timeout(2500)
    print("4) approfondisci in chat:",log[-3:],"| fonti in chat:",pg.locator(".ass-fonti").count())
    print("errori JS:",errs); br.close()
