import json
from playwright.sync_api import sync_playwright
RISP="Ecco come procedere per la CILA.\n\n1. Prima verifica la conformità urbanistica dell'immobile. Serve la visura e la planimetria.\n2. Poi prepara la relazione tecnica asseverata. Indica i lavori uno per uno.\n3. Infine deposita la pratica allo sportello del Comune. Conserva la ricevuta.\n\nSe vuoi preparo io il modello."
def route(r):
    if r.request.method=="GET": return r.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]}]})
    if "tts" in r.request.url: return r.fulfill(status=429,json={"error":{"message":"q"}})
    return r.fulfill(json={"candidates":[{"content":{"parts":[{"text":RISP}]}}]})
INIT="""if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_scaletta','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_voce','true');localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));
localStorage.setItem('ass_pratiche',JSON.stringify([{id:'p1',fig:'geometra',team:[],cliente:'',titolo:'CILA via Roma',note:'',stato:'aperta',creata:1,agg:1,n:0,ult:'',moduli:{},compiti:[]}]));}
window.__parlate=[];const SS={speaking:false,pending:false,paused:false,getVoices:()=>[{name:'it',lang:'it-IT'}],speak(u){window.__parlate.push(u.text);SS.speaking=true;SS._u=u;SS._t=setTimeout(()=>{SS.speaking=false;u.onend&&u.onend()},1000)},cancel(){clearTimeout(SS._t);SS.speaking=false;const u=SS._u;SS._u=null;u&&u.onerror&&u.onerror({error:'interrupted'})},pause(){},resume(){},onvoiceschanged:null};
Object.defineProperty(window,'speechSynthesis',{value:SS,configurable:true});window.SpeechSynthesisUtterance=function(t){this.text=t};"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.route("https://generativelanguage.googleapis.com/**",route); ctx.add_init_script(INIT)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500)
    pg.mouse.click(200,400)  # primo tocco: arma il tasto indietro
    ev=lambda js: pg.evaluate(js)
    stato=lambda: ev("""(()=>{const t=document.body.dataset.tab;const b=document.querySelector('#studio-box');return t+' | '+(document.querySelector('#uscita:not([hidden])')?'DIALOGO USCITA':'')+(b&&t==='studio'?(document.querySelector('.ass-ptabs')?'pratica:'+(document.querySelector('.ass-ptabs .on')||{}).innerText:(document.querySelector('[data-ass-tutte].on')?'Tutte':'altro studio')):'')+(document.querySelector('[data-ass-modx]')?' +modello':'')})()""")
    ev("vaiTab('studio'); window.aggiornaStudio()"); pg.wait_for_timeout(200)
    ev("document.querySelector('[data-ass-fig=geometra]').click()"); pg.wait_for_timeout(200)
    ev("document.querySelector('[data-ass-apri]').click()"); pg.wait_for_timeout(200)
    ev("document.querySelector('[data-ptab=modelli]').click()"); pg.wait_for_timeout(200)
    ev("document.querySelector('[data-ass-mod=cila]').click()"); pg.wait_for_timeout(200)
    print("inizio:",stato())
    for i in range(7):
        pg.go_back(); pg.wait_for_timeout(300); print("indietro",i+1,":",stato()); pg.mouse.click(5,5) if False else None
        if "DIALOGO" in stato(): break
    ev("document.querySelector('[data-uscita=no]').click()"); pg.wait_for_timeout(200); print("dopo No:",stato(), pg.url)
    pg.go_back(); pg.wait_for_timeout(300); print("indietro ancora:",stato())
    ev("document.querySelector('[data-uscita=no]').click()"); pg.wait_for_timeout(200)
    # --- audio ---
    ev("vaiTab('studio'); window.aggiornaStudio(); document.querySelector('[data-ass-apri]').click()"); pg.wait_for_timeout(300)
    pg.fill("#ass-in","Come faccio la CILA?"); ev("document.querySelector('#ass-in').dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('[data-ass-wa=ass-in]').click()"); pg.wait_for_timeout(900)
    bar=lambda: ev("(document.querySelector('.ass-lbar-t')||{}).textContent||'-'")
    lg=lambda: ev("(document.querySelector('.ass-leggo')||{textContent:'-'}).textContent.slice(0,50)")
    print("lettura:",bar(),"| evidenziato:",lg())
    pg.wait_for_timeout(1300); print("dopo 1,3 s:",bar(),"| evidenziato:",lg())
    ev("document.querySelector('[data-ass-lplay]').click()"); n1=ev("__parlate.length"); pg.wait_for_timeout(1200); n2=ev("__parlate.length")
    print("pausa:",bar(),"| frasi lette in pausa:",n2-n1)
    ev("document.querySelector('[data-ass-lplay]').click()"); pg.wait_for_timeout(500); print("riprendi:",bar(),"| ultima frase:",ev("__parlate[__parlate.length-1]")[:60])
    pg.go_back(); pg.wait_for_timeout(400); n1=ev("__parlate.length"); pg.wait_for_timeout(1200); print("uscito dalla chat:",stato(),"| frasi lette fuori:",ev("__parlate.length")-n1)
    ev("document.querySelector('[data-ass-apri]').click()"); pg.wait_for_timeout(300); print("rientro:",bar())
    ev("document.querySelector('[data-ass-lplay]').click()"); pg.wait_for_timeout(500); print("ripresa:",bar())
    ev("document.querySelector('[data-ass-lnext]').click()"); pg.wait_for_timeout(200); print("avanti:",bar())
    ev("document.querySelector('[data-ass-lstop]').click()"); pg.wait_for_timeout(300); print("stop:",bar())
    pg.screenshot(path="/tmp/lett.png")
    print("errori:",errs); b.close()
