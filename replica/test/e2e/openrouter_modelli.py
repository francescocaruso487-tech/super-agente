# OpenRouter: elenco dei modelli gratuiti, scelta di un modello, prova, giro automatico, limite al minuto
import json
from playwright.sync_api import sync_playwright
log=[]; S={"min":False}
H={"Access-Control-Allow-Origin":"*"}
MOD=[{"id":"liquid/lfm-3-1.7b:free","name":"LFM 3 1.7B (free)","context_length":262144},
     {"id":"google/gemma-4-31b-it:free","name":"Gemma 4 31B (free)","context_length":131072},
     {"id":"nvidia/nemotron-3-ultra-550b-a55b:free","name":"Nemotron 3 Ultra (free)","context_length":262144},
     {"id":"cohere/north-mini-code:free","name":"North Mini Code (free)","context_length":128000},
     {"id":"deepseek/deepseek-v4:free","name":"DeepSeek V4 (free)","context_length":163840},
     {"id":"anthropic/claude-fable-5.2","name":"Claude","context_length":400000}]
def orr(r):
    u=r.request.url
    if u.endswith("/models"): return r.fulfill(json={"data":MOD},headers=H)
    if u.endswith("/key"): return r.fulfill(json={"data":{"is_free_tier":True}},headers=H)
    b=json.loads(r.request.post_data); log.append(b["model"])
    if S["min"]: return r.fulfill(status=429,json={"error":{"message":"Rate limit exceeded: free-models-per-min.","code":429}},headers=H)
    if "deepseek" in b["model"]: return r.fulfill(status=429,json={"error":{"message":"temporarily rate-limited upstream","code":429}},headers=H)
    return r.fulfill(json={"choices":[{"message":{"content":"Sono "+b["model"]}}]},headers=H)
with sync_playwright() as p:
    br=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=br.new_context(viewport={"width":412,"height":915},service_workers="block")
    ctx.route("https://openrouter.ai/**",orr); ctx.route("https://generativelanguage.googleapis.com/**",lambda r:r.fulfill(status=500))
    ctx.add_init_script("localStorage.setItem('ass_libere','false');localStorage.setItem('ass_libere_fix187','true');localStorage.setItem('ass_auto','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');localStorage.setItem('ass_coll','false')")
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8793/"); pg.wait_for_timeout(1500)
    pg.evaluate("vaiTab('studio'); window.aggiornaStudio()"); pg.wait_for_timeout(300)
    def c(s):
        if s=="[data-ass-invia]": pg.evaluate("(()=>{const b=document.createElement('button');b.setAttribute('data-ass-invia','');document.body.appendChild(b);b.click();b.remove()})()")
        else: pg.evaluate(f"document.querySelector('{s}').click()")
        pg.wait_for_timeout(400)
    pg.fill("#ass-okey","sk-or-v1-"+"a"*40); c("[data-ass-salva]"); c("[data-ass-chiudimp]")
    print("giro automatico:",pg.evaluate("JSON.parse(localStorage.ass_or_mod2||'null')"))
    print("tasto chiavi:",pg.locator("[data-ass-imp]").count()); c("[data-ass-imp]"); pg.wait_for_timeout(600)
    if pg.locator("#ass-omod").count()==0: print("!! menu modello non trovato")
    print("opzioni:",pg.eval_on_selector_all("#ass-omod option","o=>o.map(x=>x.value||'(auto)')"))
    pg.evaluate("document.querySelector('.ass-vimp').open=true")
    pg.select_option("#ass-omod","google/gemma-4-31b-it:free"); c("[data-ass-orprova]"); pg.wait_for_timeout(800)
    print("prova:",pg.locator("#ass-orinfo").inner_text())
    pg.screenshot(path="replica/screens/openrouter_modelli.png",full_page=False)
    c("[data-ass-salva]"); print("scelto:",pg.evaluate("localStorage.ass_omod"))
    c('[data-ass-fig="geometra"]'); c('[data-ass-nuovap]'); pg.fill("#ass-tit","Prova modelli"); c('[data-ass-crea]')
    n=len(log); pg.fill("#ass-in","Che pratica serve per una finestra?"); c('[data-ass-invia]'); pg.wait_for_timeout(2500)
    print("1) chiamate:",log[n:],"| risposta:",pg.locator(".ass-a").last.inner_text()[:120].replace("\n"," | "))
    pg.evaluate("localStorage.ass_omod=''"); pg.evaluate("localStorage.removeItem('ass_skip')")
    n=len(log); pg.fill("#ass-in","E un soppalco?"); c('[data-ass-invia]'); pg.wait_for_timeout(2500)
    print("2) automatico, chiamate:",log[n:],"| risposta:",pg.locator(".ass-a").last.inner_text()[:120].replace("\n"," | "))
    S["min"]=True; n=len(log); pg.fill("#ass-in","Terza"); c('[data-ass-invia]'); pg.wait_for_timeout(2500)
    print("3) limite al minuto, chiamate (deve essere 1):",log[n:],"skip:",pg.evaluate("Object.keys(JSON.parse(localStorage.ass_skip||'{}'))"))
    print("errori JS:",errs); br.close()
