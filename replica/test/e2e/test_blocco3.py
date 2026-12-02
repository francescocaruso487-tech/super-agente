import json
from playwright.sync_api import sync_playwright
sysp=[]; n={"c":0}
def route(r):
    if r.request.method=="GET": return r.fulfill(json={"models":[{"name":"models/gemini-3-flash","supportedGenerationMethods":["generateContent"]}]})
    if "tts" in r.request.url: return r.fulfill(status=429,json={"error":{"message":"q"}})
    body=json.loads(r.request.post_data); sysp.append(body["systemInstruction"]["parts"][0]["text"]); q=body["contents"][-1]["parts"][-1]["text"]; n["c"]+=1
    if n["c"]==1: txt="Per l'abitazione affittata a canone concordato l'IMU si riduce.\nCALCOLO: imu | rendita=800; cat=A; aliq=10,6; poss=100; mesi=12; rid=Affitto a canone concordato (imposta −25%)\nDOCUMENTO: imuprec"
    else: txt="DOCUMENTO GENERATO: verifica IMU..."
    return r.fulfill(json={"candidates":[{"content":{"parts":[{"text":txt}]}}]})
INIT="""if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('ass_ingresso',JSON.stringify('chiedi'));localStorage.setItem('ass_auto','false');localStorage.setItem('ass_coll','false');localStorage.setItem('ass_voce','false');localStorage.setItem('ass_scaletta','false');localStorage.setItem('ass_ultimo_backup',Date.now());localStorage.setItem('ass_key',JSON.stringify('AQ.Ab8RN6'+'x'.repeat(40)));
localStorage.setItem('ass_clienti',JSON.stringify([{id:'c1',nome:'Mario Rossi',tel:'3331234567'}]));localStorage.setItem('ass_pratiche',JSON.stringify([{id:'p1',fig:'caf',team:[],cliente:'c1',titolo:'Mario Rossi – successione',note:'',stato:'aperta',creata:1,agg:1,n:0,ult:'',moduli:{successione:{data:'2026-10-15'}},compiti:[{fig:'caf',t:'Raccogliere visure',q:'entro 7 giorni',ok:false}]}]));}"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":412,"height":915},service_workers="block",accept_downloads=True); ctx.route("https://generativelanguage.googleapis.com/**",route); ctx.add_init_script(INIT)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    popups=[]; ctx.on("page",lambda x: popups.append(x.url))
    pg.goto("http://localhost:8792/"); pg.wait_for_timeout(1500)
    pg.evaluate("vaiTab('studio'); window.aggiornaStudio(); document.querySelector('.ass-area [data-ass-apri]').click()"); pg.wait_for_timeout(400)
    pg.fill("#ass-in","Quanto paga di IMU per la casa affittata a canone concordato?"); pg.evaluate("document.querySelector('#ass-in').dispatchEvent(new Event('input',{bubbles:true}))"); pg.evaluate("document.querySelector('[data-ass-wa=ass-in]').click()"); pg.wait_for_timeout(1500)
    print("calcoli nel prompt:", "CALCOLI:" in sysp[0] and "imu (" in sysp[0])
    print("card calcolo:",pg.evaluate("(document.querySelector('.ass-calcres')||{innerText:'-'}).innerText.replace(/\\n/g,' | ').slice(0,200)"))
    print("proposta doc:",pg.evaluate("[...document.querySelectorAll('.ass-a')].map(e=>e.innerText).filter(t=>t.includes('Lo preparo'))[0]?.slice(0,120)"))
    print("compiti:",pg.evaluate("JSON.parse(localStorage.getItem('ass_pratiche'))[0].compiti.map(c=>c.t+' '+(c.d||''))"))
    pg.evaluate("(()=>{const L=[...document.querySelectorAll('[data-ass-req][data-scelta=si]')];L[L.length-1].click()})()"); pg.wait_for_timeout(1500)
    print("generato:", n["c"], pg.evaluate("[...document.querySelectorAll('.ass-reqok')].map(e=>e.innerText)"))
    pg.evaluate("document.querySelector('[data-ass-richdoc=wa]').click()"); pg.wait_for_timeout(800)
    print("whatsapp:",[u[:90] for u in popups])
    pg.evaluate("document.querySelector('[data-ptab=compiti]').click()"); pg.wait_for_timeout(300)
    with pg.expect_download() as d: pg.evaluate("document.querySelector('[data-ass-ics]').click()")
    print("ics:",open(d.value.path()).read().count("VALARM"))
    print("errori:",errs); b.close()
