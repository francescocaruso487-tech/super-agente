# Modelli a pagamento nel menu OpenRouter: elencati a parte, mai in automatico; senza crediti (402) si passa da soli a un gratuito
import json
from playwright.sync_api import sync_playwright
log=[]; H={"Access-Control-Allow-Origin":"*"}
P=lambda a,b:{"prompt":str(a/1e6),"completion":str(b/1e6)}
MOD=[{"id":"google/gemma-4-31b-it:free","name":"Google: Gemma 4 31B (free)","context_length":131072,"pricing":P(0,0)},
 {"id":"anthropic/claude-opus-5.5","name":"Anthropic: Claude Opus 5.5","context_length":1000000,"created":300,"pricing":P(5,25)},
 {"id":"anthropic/claude-sonnet-5.5","name":"Anthropic: Claude Sonnet 5.5","context_length":1000000,"created":299,"pricing":P(3,15)},
 {"id":"anthropic/claude-3-haiku","name":"Anthropic: Claude 3 Haiku","context_length":200000,"created":1,"pricing":P(0.25,1.25)},
 {"id":"openai/gpt-6.2-sol","name":"OpenAI: GPT-6.2 Sol","context_length":400000,"created":290,"pricing":P(2,8)},
 {"id":"openai/gpt-6.2-sol:batch","name":"batch","context_length":400000,"created":291,"pricing":P(1,4)},
 {"id":"deepseek/deepseek-v4","name":"DeepSeek: DeepSeek V4","context_length":163840,"created":280,"pricing":P(0.3,1.1)}]
def orr(r):
    u=r.request.url
    if u.endswith("/models"): return r.fulfill(json={"data":MOD},headers=H)
    if u.endswith("/key"): return r.fulfill(json={"data":{"is_free_tier":True}},headers=H)
    b=json.loads(r.request.post_data); log.append(b["model"])
    if not b["model"].endswith(":free") and b["model"]!="openrouter/free": return r.fulfill(status=402,json={"error":{"message":"Insufficient credits","code":402}},headers=H)
    return r.fulfill(json={"choices":[{"message":{"content":"Risposta gratuita."}}]},headers=H)
with sync_playwright() as p:
    br=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=br.new_context(viewport={"width":412,"height":915},service_workers="block")
    ctx.route("https://openrouter.ai/**",orr); ctx.route("https://generativelanguage.googleapis.com/**",lambda r:r.fulfill(status=500))
    ctx.add_init_script("localStorage.setItem('ass_libere','false');localStorage.setItem('ass_libere_fix187','true');localStorage.setItem('ass_auto','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');localStorage.setItem('ass_coll','false')")
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8793/"); pg.wait_for_timeout(1500)
    pg.evaluate("vaiTab('studio'); window.aggiornaStudio()"); pg.wait_for_timeout(300)
    def c(s):
        if s in ("[data-ass-invia]",): pg.evaluate("(()=>{const b=document.createElement('button');b.setAttribute('data-ass-invia','');document.body.appendChild(b);b.click();b.remove()})()")
        else: pg.evaluate(f"document.querySelector('{s}').click()")
        pg.wait_for_timeout(500)
    pg.fill("#ass-okey","sk-or-v1-"+"a"*40); c("[data-ass-salva]"); pg.wait_for_timeout(800)
    print("auto:",pg.evaluate("JSON.parse(localStorage.ass_or_mod2).auto"))
    print("gruppi:",pg.eval_on_selector_all("#ass-omod optgroup","g=>g.map(x=>x.label+': '+[...x.children].map(o=>o.textContent).join(' | '))"))
    pg.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)"); pg.select_option("#ass-omod","anthropic/claude-opus-5.5"); c("[data-ass-orprova]"); pg.wait_for_timeout(800)
    print("prova pagamento:",pg.locator("#ass-orinfo").inner_text())
    c("[data-ass-salva]"); c("[data-ass-chiudimp]") if pg.locator("[data-ass-chiudimp]").count() else None
    c('[data-ass-fig="geometra"]'); c('[data-ass-nuovap]'); pg.fill("#ass-tit","Prova pagamento"); c('[data-ass-crea]')
    n=len(log); pg.fill("#ass-in","Che pratica serve?"); c('[data-ass-invia]'); pg.wait_for_timeout(2500)
    print("1) chiamate:",log[n:],"|",pg.locator(".ass-a").last.inner_text()[:220].replace("\n"," | "))
    n=len(log); pg.fill("#ass-in","Seconda"); c('[data-ass-invia]'); pg.wait_for_timeout(2500)
    print("2) (claude saltato per 6 ore) chiamate:",log[n:])
    print("errori JS:",errs); br.close()
