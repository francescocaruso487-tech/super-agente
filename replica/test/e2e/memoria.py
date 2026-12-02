import json
from playwright.sync_api import sync_playwright
sysp=[]
def route(r):
    if r.request.method=="GET": return r.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]}]})
    if "tts" in r.request.url: return r.fulfill(status=429,json={"error":{"message":"q"}})
    body=json.loads(r.request.post_data); sysp.append(body["systemInstruction"]["parts"][0]["text"])
    return r.fulfill(json={"candidates":[{"content":{"parts":[{"text":"Serve la CILA.\nFATTO: bagno da rifare con spostamento dei sanitari\nFATTO: immobile con condono del 1986\nFATTO CLIENTE: preferisce essere contattato la mattina"}]}}]})
INIT="""if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_voce','false');localStorage.setItem('ass_scaletta','false');localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));
localStorage.setItem('ass_clienti',JSON.stringify([{id:'c1',nome:'Mario Rossi',cf:'RSSMRA70C12B963X'}]));localStorage.setItem('ass_pratiche',JSON.stringify([{id:'p1',fig:'geometra',team:[],cliente:'c1',titolo:'Mario Rossi – bagno',note:'',stato:'aperta',creata:1,agg:1,n:0,ult:'',moduli:{cila:{zona:'B2'}},compiti:[{fig:'geometra',t:'Rilievo',q:'domani',ok:false}]}]));}"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.route("https://generativelanguage.googleapis.com/**",route); ctx.add_init_script(INIT)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500)
    pg.evaluate("vaiTab('studio'); window.aggiornaStudio()"); pg.wait_for_timeout(300)
    print("scrivania:",pg.evaluate("(document.querySelector('.ass-area')||{innerText:'-'}).innerText.replace(/\\n/g,' | ').slice(0,200)"))
    pg.evaluate("document.querySelector('.ass-area [data-ass-apri]').click()"); pg.wait_for_timeout(400)
    pg.fill("#ass-in","Devo rifare il bagno spostando i sanitari"); pg.evaluate("document.querySelector('#ass-in').dispatchEvent(new Event('input',{bubbles:true}))"); pg.evaluate("document.querySelector('[data-ass-wa=ass-in]').click()"); pg.wait_for_timeout(1500)
    print("fatti:",pg.evaluate("JSON.parse(localStorage.getItem('ass_pratiche'))[0].fatti.map(x=>x.t)"))
    print("profilo:",pg.evaluate("JSON.parse(localStorage.getItem('ass_clienti'))[0].profilo"))
    print("FATTO visibile in chat?", "FATTO:" in pg.evaluate("document.querySelector('#studio-box').innerText"))
    pg.fill("#ass-in","E i costi?"); pg.evaluate("document.querySelector('#ass-in').dispatchEvent(new Event('input',{bubbles:true}))"); pg.evaluate("document.querySelector('[data-ass-wa=ass-in]').click()"); pg.wait_for_timeout(1500)
    print("memoria nel prompt:", "condono del 1986" in sysp[-1], "| nome nel prompt:", "Rossi" in sysp[-1])
    pg.evaluate("localStorage.setItem('ass_pratiche', JSON.stringify(JSON.parse(localStorage.getItem('ass_pratiche')).map(p=>({...p,agg:1}))))"); pg.reload(); pg.wait_for_timeout(1500)
    pg.evaluate("vaiTab('studio'); window.aggiornaStudio(); document.querySelector('.ass-area [data-ass-apri]').click()"); pg.wait_for_timeout(400)
    print("stato:",pg.evaluate("(document.querySelector('.ass-stato[open]')||{innerText:'chiuso'}).innerText.replace(/\\n/g,' | ').slice(0,300)"))
    pg.screenshot(path="/home/claude/super-agente/replica/screens/v109-stato.png")
    print("errori:",errs); b.close()
