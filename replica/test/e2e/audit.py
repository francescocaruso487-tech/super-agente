import json
from playwright.sync_api import sync_playwright
tts=[]
def route(r):
    if r.request.method=="GET": return r.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]},{"name":"models/gemini-2.5-flash-preview-tts","supportedGenerationMethods":["generateContent"]}]})
    if "tts" in r.request.url: tts.append(r.request.post_data); return r.fulfill(status=429,json={"error":{"message":"q"}})
    return r.fulfill(json={"candidates":[{"content":{"parts":[{"text":"Gentile {{CLIENTE.NOME}}, ok."}]}}]})
INIT="""if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));
localStorage.setItem('ass_clienti',JSON.stringify([{id:'c1',nome:'Mario Rossi',cf:'RSSMRA70C12B963X'}]));localStorage.setItem('ass_pratiche',JSON.stringify([{id:'p1',fig:'geometra',team:[],cliente:'c1',titolo:'Mario Rossi – CILA',note:'',stato:'aperta',creata:1,agg:1,n:0,ult:''}]));}"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block",accept_downloads=True); ctx.route("https://generativelanguage.googleapis.com/**",route); ctx.add_init_script(INIT)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500)
    pg.evaluate("vaiTab('studio'); window.aggiornaStudio()"); pg.wait_for_timeout(300)
    print("banner:",pg.evaluate("(document.querySelector('.ass-backup')||{innerText:'-'}).innerText.slice(0,60)"))
    with pg.expect_download() as d: pg.evaluate("document.querySelector('[data-ass-backup]').click()")
    data=json.load(open(d.value.path())); print("backup v:",data["v"],"docs:",len(data["documenti"]),"imp:",list(data["impostazioni"].keys())[:3]); pg.wait_for_timeout(300)
    print("banner dopo:",pg.evaluate("!!document.querySelector('.ass-backup')"))
    pg.evaluate("document.querySelector('[data-ass-fig=geometra]').click()"); pg.wait_for_timeout(300)
    pg.evaluate("[...document.querySelectorAll('[data-ass-apri]')].forEach(b=>b.dataset.assApri==='p1'&&b.click())"); pg.wait_for_timeout(300)
    pg.fill("#ass-in","Mario Rossi chiede la CILA"); pg.evaluate("document.querySelector('#ass-in').dispatchEvent(new Event('input',{bubbles:true}))"); pg.evaluate("document.querySelector('[data-ass-wa=ass-in]').click()"); pg.wait_for_timeout(2000)
    print("TTS chiamate:",len(tts),"contiene nome?", any("Rossi" in x or "RSSMRA" in x for x in tts))
    print("errori:",errs); b.close()
