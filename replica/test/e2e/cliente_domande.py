# il cliente fa domande tecniche: prima la risposta completa, poi il colloquio; una domanda durante il colloquio riceve risposta e il colloquio riprende
import json
from playwright.sync_api import sync_playwright
chiamate=[]
def route(r):
    if r.request.method=="GET": return r.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]}]})
    if "tts" in r.request.url: return r.fulfill(status=429,json={"error":{"message":"q"}})
    body=json.loads(r.request.post_data); si=body["systemInstruction"]["parts"][0]["text"]; q=body["contents"][-1]["parts"][-1]["text"]
    chiamate.append((si,q))
    if "Conduci il COLLOQUIO" in q:
        chiamate.append(("COLLOQUIO", "HAI GIÀ RISPOSTO" in q))
        txt=json.dumps({"risposta":"Per preparare la pratica le faccio qualche domanda.","modelli":[],"domande":[{"q":"In che Comune si trova l'immobile?","mid":"","k":""},{"q":"Di che anno è la costruzione?","mid":"","k":""}],"colleghi":[]})
    else: txt="1) Sì, per spostare un tramezzo serve la CILA. 2) Costa in genere tra 800 e 1.500 € di onorario più 50-100 € di diritti. 3) Tempi: si inizia subito dopo il deposito.\n\nCome possiamo aiutarla noi: prepariamo la CILA e il DOCFA."
    return r.fulfill(json={"candidates":[{"content":{"parts":[{"text":txt}]}}]})
INIT="if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','true');localStorage.setItem('ass_voce','false');localStorage.setItem('ass_scaletta','false');localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));}"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.route("https://generativelanguage.googleapis.com/**",route); ctx.add_init_script(INIT)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500); ev=pg.evaluate
    ev("vaiTab('studio');aggiornaStudio();document.querySelector('[data-ass-acc]').click()"); pg.wait_for_timeout(300)
    pg.fill("#ass-acc-in","Sono Mario Bianchi, voglio spostare un tramezzo in casa: serve un permesso? Quanto costa e quanto tempo ci vuole?")
    ev("document.querySelector('[data-ass-wa=ass-acc-in]').click()"); pg.wait_for_timeout(2500)
    msgs=lambda: ev("[...document.querySelectorAll('.ass-a,.ass-u,.ass-v')].map(e=>(e.className.match(/ass-[auv]\\b/)||[''])[0]+': '+e.innerText.replace(/\\n/g,' ').slice(0,70))")
    print("istruzione cliente usata:", any("IL CLIENTE TI HA FATTO DELLE DOMANDE" in si for si,q in chiamate), "| colloquio sa che ho già risposto:", ("COLLOQUIO", True) in chiamate)
    for m in msgs(): print("  ",m)
    pg.fill("#ass-in","Ma scusi, devo avvisare anche il condominio?"); ev("document.querySelector('#ass-in').dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('[data-ass-wa=ass-in]').click()"); pg.wait_for_timeout(1800)
    print("--- domanda durante il colloquio")
    for m in msgs()[-4:]: print("  ",m)
    pg.fill("#ass-in","Caserta"); ev("document.querySelector('#ass-in').dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('[data-ass-wa=ass-in]').click()"); pg.wait_for_timeout(800)
    print("--- risposta normale"); 
    for m in msgs()[-2:]: print("  ",m)
    print("errori:",errs); b.close()
