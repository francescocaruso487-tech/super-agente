# cosa arriva davvero all'IA: dimensione delle istruzioni e dati personali mascherati
import json
from playwright.sync_api import sync_playwright
corpi=[]
def route(r):
    if r.request.method=="GET": return r.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]}]})
    if "tts" in r.request.url: return r.fulfill(status=429,json={"error":{"message":"q"}})
    corpi.append(r.request.post_data); return r.fulfill(json={"candidates":[{"content":{"parts":[{"text":"Ok."}]}}]})
INIT="""if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_voce','false');localStorage.setItem('ass_scaletta','false');localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));
localStorage.setItem('ass_clienti',JSON.stringify([{id:'c1',nome:'Mario Rossi',cf:'RSSMRA70A01F912Z',tel:'3331234567'},{id:'c2',nome:'Anna Bianchi'}]));
localStorage.setItem('ass_pratiche',JSON.stringify([{id:'p1',fig:'ambiente',team:[],cliente:'c1',titolo:'Mario Rossi – scarico',note:'',stato:'aperta',creata:1,agg:1,n:0,ult:'',moduli:{segnalaz:{segnalante:'Luigi Verdi',testimoni:'Carla Neri'}},compiti:[]}]));}"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.route("https://generativelanguage.googleapis.com/**",route); ctx.add_init_script(INIT)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500)
    pg.evaluate("vaiTab('studio');aggiornaStudio();document.querySelector('[data-ass-apri]').click()"); pg.wait_for_timeout(300)
    pg.fill("#ass-in","Mario Rossi (RSSMRA70A01F912Z, 333 1234567) ha visto lo scarico con Luigi Verdi e Carla Neri; ne ha parlato anche Anna Bianchi. IBAN IT60X0542811101000000123456")
    pg.evaluate("document.querySelector('#ass-in').dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('[data-ass-wa=ass-in]').click()"); pg.wait_for_timeout(1200)
    c=corpi[-1]; d=json.loads(c); sysl=len(d["systemInstruction"]["parts"][0]["text"])
    trapelati=[x for x in ["Mario Rossi","RSSMRA70A01F912Z","3331234567","333 1234567","Luigi Verdi","Carla Neri","Anna Bianchi","IT60X0542811101000000123456"] if x in c]
    print("istruzioni (caratteri):",sysl,"| dati personali arrivati all'IA:",trapelati or "nessuno")
    print("domanda inviata:",d["contents"][-1]["parts"][-1]["text"][:220])
    print("errori:",errs); b.close()
