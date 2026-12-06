# IA di riserva: Gemini esaurito (429) -> OpenRouter (modelli :free) -> Groq
import json
from playwright.sync_api import sync_playwright
log=[]; S={"or_giorno":False}
def gem(r):
    if r.request.method=="GET": return r.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]}]})
    log.append("gemini"); return r.fulfill(status=429,json={"error":{"message":"quota"}})
def orr(r):
    u=r.request.url
    if u.endswith("/models"): return r.fulfill(json={"data":[{"id":"x/piccolo:free","context_length":8000},{"id":"meta-llama/llama-3.3-70b-instruct:free","context_length":131072},{"id":"deepseek/deepseek-chat-v3-0324:free","context_length":163840},{"id":"openai/gpt-5:paid","context_length":400000}]},headers={"Access-Control-Allow-Origin":"*"})
    b=json.loads(r.request.post_data); log.append(("openrouter",b["model"],r.request.headers.get("authorization","")[:13],[m["role"] for m in b["messages"]][:2]))
    if S["or_giorno"]: return r.fulfill(status=429,json={"error":{"message":"Rate limit exceeded: free-models-per-day. Add 10 credits","code":429}})
    if "deepseek" in b["model"]: return r.fulfill(status=429,json={"error":{"message":"deepseek is temporarily rate-limited upstream","code":429}})
    return r.fulfill(json={"choices":[{"message":{"content":"Serve la **CILA** (risposta da OpenRouter)."}}]})
def groq(r):
    if r.request.method=="GET": return r.fulfill(status=500,json={},headers={"Access-Control-Allow-Origin":"*"})
    b=json.loads(r.request.post_data); log.append(("groq",b["model"]))
    return r.fulfill(json={"choices":[{"message":{"content":"<think>ragiono</think>Serve la **SCIA** (risposta da Groq)."}}]})
with sync_playwright() as p:
    br=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=br.new_context(viewport={"width":412,"height":915},service_workers="block")
    ctx.route("https://generativelanguage.googleapis.com/**",gem); ctx.route("https://openrouter.ai/**",orr); ctx.route("https://api.groq.com/**",groq)
    ctx.add_init_script("localStorage.setItem('ass_libere','false');localStorage.setItem('ass_libere_fix187','true');localStorage.setItem('ass_auto','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');localStorage.setItem('ass_coll','false')")
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8793/"); pg.wait_for_timeout(1500)
    pg.evaluate("vaiTab('studio'); window.aggiornaStudio()"); pg.wait_for_timeout(300)
    def c(s):
        if s=="[data-ass-invia]": pg.evaluate("(()=>{const b=document.createElement('button');b.setAttribute('data-ass-invia','');document.body.appendChild(b);b.click();b.remove()})()")
        else: pg.evaluate(f"document.querySelector('{s}').click()")
        pg.wait_for_timeout(350)
    print("campi chiave:",pg.locator("#ass-key").count(),pg.locator("#ass-okey").count(),pg.locator("#ass-gkey").count())
    pg.fill("#ass-okey","sk-or-sbagliata"); c("[data-ass-salva]"); print("errore:",pg.locator(".ass-err").inner_text())
    pg.fill("#ass-key","AQ.Ab8RN6"+"x"*40); pg.fill("#ass-okey","sk-or-v1-"+"a"*40); pg.fill("#ass-gkey","gsk_"+"b"*40); c("[data-ass-salva]"); c("[data-ass-chiudimp]")
    print("salvate:",pg.evaluate("[localStorage.ass_key,localStorage.ass_okey,localStorage.ass_gkey].map(x=>!!x)"))
    pg.screenshot(path="replica/screens/riserve_dopo_salva.png")
    c('[data-ass-fig="geometra"]'); c('[data-ass-nuovap]'); pg.fill("#ass-tit","Prova riserve"); c('[data-ass-crea]')
    pg.fill("#ass-in","Che pratica serve per una finestra?"); c('[data-ass-invia]'); pg.wait_for_timeout(2500)
    print("1) risposta:",pg.locator(".ass-a").last.inner_text()[:200].replace("\n"," | "))
    S["or_giorno"]=True; pg.evaluate("(()=>{const s=JSON.parse(localStorage.ass_skip||'{}');for(const k in s)if(/llama/.test(k))delete s[k];localStorage.ass_skip=JSON.stringify(s)})()")
    pg.fill("#ass-in","E per un soppalco?"); c('[data-ass-invia]'); pg.wait_for_timeout(2500)
    print("2) risposta:",pg.locator(".ass-a").last.inner_text()[:200].replace("\n"," | "))
    print("salti:",pg.evaluate("Object.keys(JSON.parse(localStorage.ass_skip||'{}'))"))
    n=len(log); pg.fill("#ass-in","Terza domanda"); c('[data-ass-invia]'); pg.wait_for_timeout(2500)
    print("3) chiamate (OpenRouter fermo fino a domani):",log[n:])
    print("log:",log[:n]); print("errori JS:",errs); br.close()
