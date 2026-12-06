# SambaNova e Cohere come riserve: chiavi, prova, giro (OpenRouter fermo -> Groq assente -> SambaNova -> Cohere), consumi
import json
from playwright.sync_api import sync_playwright
log=[]; H={"Access-Control-Allow-Origin":"*"}; S={"sn429":False}
def orr(r):
    if r.request.url.endswith("/models"): return r.fulfill(json={"data":[{"id":"google/gemma-4-31b-it:free","context_length":131072}]},headers=H)
    log.append("openrouter"); return r.fulfill(status=429,json={"error":{"message":"Rate limit exceeded: free-models-per-day","code":429}},headers=H)
def sn(r):
    if r.request.url.endswith("/models"): return r.fulfill(json={"data":[{"id":"Meta-Llama-3.1-8B-Instruct"},{"id":"Meta-Llama-3.3-70B-Instruct"},{"id":"gpt-oss-120b"},{"id":"E5-Mistral-7B-Instruct-embed"}]},headers=H)
    b=json.loads(r.request.post_data); log.append(("sambanova",b["model"]))
    if S["sn429"]: return r.fulfill(status=429,json={"error":{"message":"Rate limit exceeded for requests per day","code":429}},headers=H)
    return r.fulfill(json={"choices":[{"message":{"content":"Risposta SambaNova."}}],"usage":{"total_tokens":900}},headers=H)
def co(r):
    if r.request.url.endswith("/models"): return r.fulfill(status=404,json={},headers=H)
    b=json.loads(r.request.post_data); log.append(("cohere",b["model"]))
    return r.fulfill(json={"choices":[{"message":{"content":"Risposta Cohere."}}],"usage":{"total_tokens":700}},headers=H)
with sync_playwright() as p:
    br=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=br.new_context(viewport={"width":412,"height":915},service_workers="block")
    ctx.route("https://openrouter.ai/**",orr); ctx.route("https://api.sambanova.ai/**",sn); ctx.route("https://api.cohere.ai/**",co); ctx.route("https://generativelanguage.googleapis.com/**",lambda r:r.fulfill(status=500))
    ctx.add_init_script("localStorage.setItem('ass_libere','false');localStorage.setItem('ass_libere_fix187','true');localStorage.setItem('ass_auto','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');localStorage.setItem('ass_coll','false')")
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8793/"); pg.wait_for_timeout(1500)
    pg.evaluate("vaiTab('studio'); window.aggiornaStudio()"); pg.wait_for_timeout(300)
    def c(s):
        if s.startswith("[data-ass-invia]") or s=="[data-ass-studio]": pg.evaluate("(a=>{const b=document.createElement('button');b.setAttribute(a,'');document.body.appendChild(b);b.click();b.remove()})('%s')"%s[1:-1])
        else: pg.evaluate(f"document.querySelector('{s}').click()")
        pg.wait_for_timeout(500)
    pg.fill("#ass-okey","sk-or-v1-"+"a"*40); pg.fill("#ass-skey","sn-"+"s"*30); pg.fill("#ass-ckey","c"*40); c("[data-ass-salva]")
    print("conferma:",pg.locator(".ass-okbox").inner_text())
    print("stato:",pg.locator(".ass-box").first.inner_text().replace("\n"," | ")[:600])
    c('[data-ass-provaf="sambanova"]'); pg.wait_for_timeout(600); print("prova SN:",pg.locator("#ass-provaf").inner_text())
    c('[data-ass-provaf="cohere"]'); pg.wait_for_timeout(600); print("prova CO:",pg.locator("#ass-provaf").inner_text())
    c('[data-ass-provaf="groq"]'); print("prova Groq senza chiave:",pg.locator("#ass-provaf").inner_text())
    pg.screenshot(path="replica/screens/altre_ia.png",full_page=True)
    c("[data-ass-chiudimp]")
    c('[data-ass-fig="geometra"]'); c('[data-ass-nuovap]'); pg.fill("#ass-tit","Prova altre"); c('[data-ass-crea]')
    n=len(log); pg.fill("#ass-in","Che pratica serve per una finestra?"); c('[data-ass-invia]'); pg.wait_for_timeout(2500)
    print("1) chiamate:",log[n:],"|",pg.locator(".ass-a").last.inner_text()[:100].replace("\n"," | "))
    S["sn429"]=True; pg.evaluate("localStorage.removeItem('ass_skip')")
    n=len(log); pg.fill("#ass-in","E un soppalco?"); c('[data-ass-invia]'); pg.wait_for_timeout(2500)
    print("2) SambaNova finita, chiamate:",log[n:],"|",pg.locator(".ass-a").last.inner_text()[:100].replace("\n"," | "))
    pg.evaluate("""(()=>{const st=JSON.parse(localStorage.ass_uso_storia||'{}');const g=k=>{const d=new Date();d.setDate(d.getDate()-k);return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)};st[g(1)]={OpenRouter:[30,90000],Google:[12,200000],SambaNova:[5,8000]};st[g(3)]={OpenRouter:[48,120000],Groq:[20,40000]};st[g(5)]={Google:[18,300000]};localStorage.ass_uso_storia=JSON.stringify(st)})()""")
    c("[data-ass-studio]"); c("[data-ass-uso]")
    pg.locator(".ass-usobox").screenshot(path="replica/screens/consumi_settimana.png")
    print("consumi:",pg.locator(".ass-usobox").inner_text().replace("\n"," | ")[:700])
    print("errori JS:",errs); br.close()
