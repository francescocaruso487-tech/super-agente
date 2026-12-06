# Ordine: prima le IA gratuite, Google per ultima; anche i lavori automatici con ricerca web facoltativa; documenti -> Google
import json
from playwright.sync_api import sync_playwright
log=[]; H={"Access-Control-Allow-Origin":"*"}
def orr(r):
    if r.request.url.endswith("/models"): return r.fulfill(json={"data":[{"id":"google/gemma-4-31b-it:free","context_length":131072}]},headers=H)
    log.append("openrouter"); return r.fulfill(json={"choices":[{"message":{"content":"Risposta gratuita."}}]},headers=H)
def gem(r):
    if r.request.method=="GET": return r.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]}]})
    b=json.loads(r.request.post_data); log.append("google"+("+web" if b.get("tools") else "")); return r.fulfill(json={"candidates":[{"content":{"parts":[{"text":"Risposta Google."}]}}]})
with sync_playwright() as p:
    br=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=br.new_context(viewport={"width":412,"height":915},service_workers="block")
    ctx.route("https://openrouter.ai/**",orr); ctx.route("https://generativelanguage.googleapis.com/**",gem)
    ctx.add_init_script("localStorage.setItem('ass_libere','false');localStorage.setItem('ass_libere_fix187','true');localStorage.setItem('ass_auto','false');localStorage.setItem('ass_ufficio','\"no\"');localStorage.setItem('ass_avvisi','\"no\"');localStorage.setItem('ass_coll','false');if(!localStorage.ass_ordine_173)localStorage.setItem('ass_ordine','\"google\"')")
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8793/"); pg.wait_for_timeout(1500)
    print("ordine dopo l'aggiornamento (era google):",pg.evaluate("localStorage.ass_ordine"))
    pg.evaluate("vaiTab('studio'); window.aggiornaStudio()"); pg.wait_for_timeout(300)
    def c(s):
        if s=="[data-ass-invia]": pg.evaluate("(()=>{const b=document.createElement('button');b.setAttribute('data-ass-invia','');document.body.appendChild(b);b.click();b.remove()})()")
        else: pg.evaluate(f"document.querySelector('{s}').click()")
        pg.wait_for_timeout(500)
    pg.fill("#ass-key","AQ.Ab8RN6"+"x"*40); pg.fill("#ass-okey","sk-or-v1-"+"a"*40); c("[data-ass-salva]"); c("[data-ass-chiudimp]")
    c('[data-ass-fig="geometra"]'); c('[data-ass-nuovap]'); pg.fill("#ass-tit","Prova ordine"); c('[data-ass-crea]')
    n=len(log); pg.fill("#ass-in","Che pratica serve per una finestra?"); c('[data-ass-invia]'); pg.wait_for_timeout(2500)
    print("1) domanda normale:",log[n:])
    n=len(log); pg.evaluate("window.__t=1"); 
    print("errori JS:",errs); br.close()
