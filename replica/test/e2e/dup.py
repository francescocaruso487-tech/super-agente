import json
from playwright.sync_api import sync_playwright
def route(r):
    if r.request.method=="GET": return r.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]}]})
    if "tts" in r.request.url: return r.fulfill(status=429,json={"error":{"message":"q"}})
    return r.fulfill(json={"candidates":[{"content":{"parts":[{"text":"ok"}]}}]})
INIT="""if(!sessionStorage.getItem('x')){sessionStorage.setItem('x','1');localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_voce','false');localStorage.setItem('ass_scaletta','false');
localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));
localStorage.setItem('ass_clienti',JSON.stringify([{id:'a',nome:'Nicola Quintavalle'},{id:'b',nome:'Pasquale Rossi'},{id:'c',nome:'Pasquale Rossi',cf:'RSSPQL80A01B963X'},{id:'d',nome:'Rossi Pasquale',tel:'3331234567'}]));
localStorage.setItem('ass_pratiche',JSON.stringify([{id:'p1',fig:'geometra',team:[],cliente:'b',titolo:'Pasquale Rossi – voltura',note:'',stato:'aperta',creata:1,agg:1,n:0,ult:''},{id:'p2',fig:'caf',team:[],cliente:'c',titolo:'Pasquale Rossi – 730',note:'',stato:'aperta',creata:2,agg:2,n:0,ult:''}]));}"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block"); ctx.route("https://generativelanguage.googleapis.com/**",route); ctx.add_init_script(INIT)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500)
    print("rubrica:",pg.evaluate("JSON.parse(localStorage.getItem('ass_clienti')).map(c=>c.nome+' '+(c.cf||'')+' '+(c.tel||''))"))
    print("pratiche:",pg.evaluate("JSON.parse(localStorage.getItem('ass_pratiche')).map(p=>p.titolo+' → '+p.cliente)"))
    pg.evaluate("vaiTab('studio'); window.aggiornaStudio()"); pg.wait_for_timeout(300)
    pg.fill("#ass-acc-in","Buongiorno sono Pasquale Rossi, devo fare una CILA per il bagno"); pg.evaluate("document.querySelector('#ass-acc-in').dispatchEvent(new Event('input',{bubbles:true}))")
    pg.evaluate("document.querySelector('[data-ass-wa=ass-acc-in]').click()"); pg.wait_for_timeout(1500)
    print("dopo nuova visita:",pg.evaluate("JSON.parse(localStorage.getItem('ass_clienti')).length"),"clienti;",pg.evaluate("JSON.parse(localStorage.getItem('ass_pratiche')).map(p=>p.titolo+' → '+p.cliente)"))
    print("errori:",errs); b.close()
