# Più semplice, In compiti, Aiutami a decidere, Insegnami, Controlla il piano, Passaggio di consegne, Diagnosi, Lezioni imparate
import json
from playwright.sync_api import sync_playwright
chiamate=[]
def route(r):
    if r.request.method=="GET": return r.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]}]})
    if "tts" in r.request.url: return r.fulfill(status=429,json={"error":{"message":"q"}})
    body=json.loads(r.request.post_data); si=body["systemInstruction"]["parts"][0]["text"]; q=body["contents"][-1]["parts"][-1]["text"]; chiamate.append((si,q))
    if "COMPITI concreti" in q: txt="Ecco i compiti.\nCOMPITO: geometra | Richiedere visura | entro 7 giorni\nCOMPITO: geometra | Preparare CILA | entro 15 giorni"
    elif "LEZIONI IMPARATE" in q: txt="Pratica chiusa bene.\nLEZIONE: Il SUE di Caserta risponde in 20 giorni\nLEZIONE: Chiedere subito la planimetria catastale"
    else: txt="Risposta lunga di prova che spiega con tanti dettagli cosa fare per la pratica edilizia: prima si verifica la conformità, poi si prepara la CILA con la relazione asseverata, poi si deposita al SUE e infine si aggiorna il catasto."
    return r.fulfill(json={"candidates":[{"content":{"parts":[{"text":txt}]}}]})
INIT="if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_voce','false');localStorage.setItem('ass_scaletta','false');localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));localStorage.setItem('ass_pratiche',JSON.stringify([{id:'p1',fig:'geometra',team:[],cliente:'',titolo:'Bagno via Roma',note:'',stato:'aperta',creata:1,agg:1,n:0,ult:'',moduli:{},compiti:[]}]));}"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.route("https://generativelanguage.googleapis.com/**",route); ctx.add_init_script(INIT)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500); ev=pg.evaluate
    ev("vaiTab('studio');aggiornaStudio();document.querySelector('[data-ass-apri]').click()"); pg.wait_for_timeout(300)
    def manda(t):
        pg.fill("#ass-in",t); ev("document.querySelector('#ass-in').dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('[data-ass-wa=ass-in]').click()"); pg.wait_for_timeout(900)
    manda("Cosa serve per rifare il bagno?")
    print("pulsanti sotto la risposta:", ev("[...document.querySelectorAll('.ass-piede2 .mini')].map(b=>b.innerText)"))
    ev("document.querySelector('[data-ass-semplice]').click()"); pg.wait_for_timeout(900)
    print("più semplice →", "MOLTO SEMPLICE" in chiamate[-1][1])
    ev("document.querySelector('[data-ass-incompiti]').click()"); pg.wait_for_timeout(900)
    print("in compiti →", ev("JSON.parse(localStorage.getItem('ass_pratiche'))[0].compiti.map(c=>c.t+' '+(c.d||c.q))"))
    ev("document.querySelector('[data-ptab=modelli]').click()"); pg.wait_for_timeout(300)
    az=ev("[...document.querySelectorAll('[data-ass-az]')].map(b=>b.dataset.assAz)"); print("strumenti:", az)
    for k,chiave in [("decidi","AIUTA IL CLIENTE A DECIDERE"),("insegna","LEZIONE a puntate"),("piano","AVVOCATO DEL DIAVOLO"),("consegne","PASSAGGIO DI CONSEGNE"),("diagnosi","DIAGNOSI GUIDATA"),("lezioni","LEZIONI IMPARATE")]:
        ev("document.querySelector('[data-ptab=modelli]').click()"); pg.wait_for_timeout(200)
        ev(f"document.querySelector('[data-ass-az={k}]').click()"); pg.wait_for_timeout(900)
        print(" ",k, "→", chiave in chiamate[-1][1])
    print("lezioni salvate:", ev("JSON.parse(localStorage.getItem('ass_lezioni')||'[]').map(x=>x.t)"))
    manda("E per il balcone?")
    print("esperienza nel prompt:", "Esperienza dello studio" in chiamate[-1][0] and "SUE di Caserta" in chiamate[-1][0])
    print("errori:",errs); b.close()
